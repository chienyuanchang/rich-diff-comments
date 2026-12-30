/**
 * Azure DevOps adapter for the Markdown PR Comments extension.
 *
 * This file is the SOURCE OF TRUTH. It's mirrored into
 * `extensions/ado/src/adapters/ado.js` by `scripts/dev-sync.ps1` at
 * build / dev-load time.
 *
 * Wraps the ADO REST API surface for PR review comments and changed-file
 * inventory. Thread endpoints were verified against a live sandbox on
 * 2026-07-22; iteration endpoints follow Microsoft's stable 7.1 contract and
 * are covered by adapter + browser fixtures pending final live confirmation.
 * See `docs/ado/ADO_ADAPTER_PLAN.md` §15/§16 and `docs/ado/ADO_DEV_NOTES.md`.
 *
 * Auth model: cookie-based. All fetches use `credentials: 'same-origin'`;
 * ADO's session cookies authenticate the request. No PAT, no bearer, no
 * CSRF header required (verified — see plan §14 decision log).
 *
 * Attaches everything to `window.ADORC` (Azure DevOps Rich Comments).
 * Dual-context export so the same file works in the browser content
 * script AND Node tests (`require('../src/adapters/ado.js')`).
 */

(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module && module.exports) {
    module.exports = api;
  } else {
    root.ADORC = root.ADORC || {};
    Object.assign(root.ADORC, api);
  }
})(typeof self !== 'undefined' ? self : globalThis, function () {
  'use strict';

  const API_VERSION = '7.1';
  const IDENTITY_PICKER_API_VERSION = '7.1-preview.1';

  // ── URL parsing ────────────────────────────────────────────────────────

  /**
   * Parse a PR page URL into its structural pieces.
   * Handles both `dev.azure.com/{org}/{project}/_git/{repo}/pullrequest/{id}`
   * and `{org}.visualstudio.com/{project}/_git/{repo}/pullrequest/{id}`.
   *
   * @param {string} pathname  window.location.pathname
   * @param {string} [hostname]  window.location.hostname
   * @returns {{org, projectName, repoName, prId, apiPathPrefix?: string} | null}
   */
  function parsePRUrl(pathname, hostname) {
    const legacy = /^([a-z0-9-]+)\.visualstudio\.com$/i.exec(hostname || '');
    if (hostname && hostname !== 'dev.azure.com' && !legacy) return null;
    const route = /^\/([^/]+)\/_git\/([^/]+)\/pullrequest\/(\d+)(?=[/?#]|$)/;
    if (legacy) {
      const m = route.exec(pathname || '');
      return m ? {
        org: legacy[1],
        projectName: m[1],
        repoName: m[2],
        prId: Number(m[3]),
        apiPathPrefix: ''
      } : null;
    }

    const m = /^\/([^/]+)\/([^/]+)\/_git\/([^/]+)\/pullrequest\/(\d+)(?=[/?#]|$)/.exec(pathname || '');
    if (!m) return null;
    return {
      org: m[1],
      projectName: m[2],
      repoName: m[3],
      prId: parseInt(m[4], 10)
    };
  }

  // Keep the existing review APIs on the current origin for session cookies.
  function apiPath(ctx, projectScoped = false) {
    const prefix = ctx.apiPathPrefix ?? `/${ctx.org}`;
    const project = projectScoped && (ctx.projectId || ctx.projectName);
    return `${prefix}${project ? `/${project}` : ''}/_apis`;
  }

  // ── Context resolution ─────────────────────────────────────────────────

  /**
   * Resolve the repository GUID (needed by the thread API) from the
   * repo name in the URL. Populates `ctx.repoId` and `ctx.projectId`
   * on the same object (mutates and returns for convenience).
   *
   * Depends on `listRepos()`, which returns all repos in the org and is
   * a cookie-authenticated endpoint like the rest.
   */
  async function resolveIds(ctx, fetchImpl) {
    fetchImpl = fetchImpl || fetch;
    if (!ctx || !ctx.org || !ctx.repoName) return ctx;
    if (ctx.repoId) return ctx; // already resolved

    const url = `${apiPath(ctx)}/git/repositories?api-version=${API_VERSION}`;
    const resp = await fetchImpl(url, { credentials: 'same-origin' });
    if (!resp.ok) {
      throw new Error(`resolveIds: repos list returned ${resp.status}`);
    }
    const data = await resp.json();
    const repo = (data.value || []).find(r => r.name === ctx.repoName);
    if (!repo) {
      throw new Error(`resolveIds: no repo named "${ctx.repoName}" in org "${ctx.org}"`);
    }
    ctx.repoId = repo.id;
    ctx.projectId = repo.project && repo.project.id;
    ctx.projectName = ctx.projectName || (repo.project && repo.project.name);
    return ctx;
  }

  // ── URL builders (kept as pure helpers for testability) ────────────────

  function threadsUrl(ctx) {
    return `${apiPath(ctx)}/git/repositories/${ctx.repoId}/pullRequests/${ctx.prId}/threads?api-version=${API_VERSION}`;
  }

  function threadUrl(ctx, threadId) {
    return `${apiPath(ctx)}/git/repositories/${ctx.repoId}/pullRequests/${ctx.prId}/threads/${threadId}?api-version=${API_VERSION}`;
  }

  function commentsUrl(ctx, threadId) {
    return `${apiPath(ctx)}/git/repositories/${ctx.repoId}/pullRequests/${ctx.prId}/threads/${threadId}/comments?api-version=${API_VERSION}`;
  }

  function commentUrl(ctx, threadId, commentId) {
    return `${apiPath(ctx)}/git/repositories/${ctx.repoId}/pullRequests/${ctx.prId}/threads/${threadId}/comments/${commentId}?api-version=${API_VERSION}`;
  }

  function pullRequestUrl(ctx) {
    return `${apiPath(ctx)}/git/repositories/${ctx.repoId}/pullRequests/${ctx.prId}?api-version=${API_VERSION}`;
  }

  /**
   * Build the project-scoped PR iterations endpoint. The project segment is
   * optional when a repository GUID is used, but including it matches ADO's
   * documented route and the file-content endpoint already used below.
   */
  function iterationsUrl(ctx) {
    return `${apiPath(ctx, true)}/git/repositories/${ctx.repoId}/pullRequests/${ctx.prId}/iterations?api-version=${API_VERSION}`;
  }

  /**
   * Build one page of changes for a PR iteration. `$compareTo=0` means compare
   * the iteration against the common commit between source and target — the
   * cumulative changed-file inventory reviewers expect for the whole PR.
   */
  function iterationChangesUrl(ctx, iterationId, opts) {
    const params = new URLSearchParams();
    params.set('$compareTo', String(opts && Number.isFinite(opts.compareTo) ? opts.compareTo : 0));
    params.set('$top', String(opts && Number.isFinite(opts.top) ? opts.top : 2000));
    params.set('$skip', String(opts && Number.isFinite(opts.skip) ? opts.skip : 0));
    params.set('api-version', API_VERSION);
    return `${apiPath(ctx, true)}/git/repositories/${ctx.repoId}/pullRequests/${ctx.prId}/iterations/${iterationId}/changes?${params.toString()}`;
  }

  /**
   * Org-scoped connection-data endpoint. Returns `{ authenticatedUser: {...}, ... }`
   * with the current user's identity — used to figure out which comments
   * "belong to me" for edit / delete affordances.
   *
   * NOTE: connectionData is a preview-only resource — passing plain
   * `7.1` returns HTTP 400 ("The requested version 7.1 of the resource
   * is under preview. The -preview flag must be supplied…"), so we
   * pin this one endpoint to `7.1-preview.1`.
   */
  function connectionDataUrl(ctx) {
    return `${apiPath(ctx)}/connectionData?connectOptions=IncludeServices&api-version=7.1-preview.1`;
  }

  function identityPickerUrl(ctx) {
    return `${apiPath(ctx)}/IdentityPicker/Identities?api-version=${IDENTITY_PICKER_API_VERSION}`;
  }

  const IDENTITY_PICKER_PROPERTIES = [
    'DisplayName', 'IsMru', 'ScopeName', 'SamAccountName', 'Active',
    'SubjectDescriptor', 'Department', 'JobTitle', 'Mail', 'MailNickname',
    'PhysicalDeliveryOfficeName', 'SignInAddress', 'Surname', 'Guest',
    'TelephoneNumber', 'Manager', 'Description'
  ];

  function normalizeIdentityPickerResults(data) {
    const groups = Array.isArray(data?.results) ? data.results : [];
    return groups.flatMap((group) => Array.isArray(group?.identities) ? group.identities : [])
      .filter((identity) => identity && identity.localId && identity.displayName && identity.active !== false)
      .map((identity) => ({
        id: String(identity.localId).toLowerCase(),
        displayName: String(identity.displayName),
        entityType: String(identity.entityType || ''),
        mail: String(identity.mail || identity.signInAddress || ''),
        scopeName: String(identity.scopeName || ''),
        subjectDescriptor: String(identity.subjectDescriptor || ''),
        isMru: identity.isMru === true
      }));
  }

  /**
   * Build a URL to fetch the contents of a file at a specific version.
   * Uses the project-scoped items endpoint because that's the shape ADO's
   * own web UI issues (as observed in the sandbox network log).
   *
   * @param {object} ctx    Must include org, projectId, repoId.
   * @param {string} path   File path (with or without leading /).
   * @param {object} opts   { version, versionType } — versionType is
   *                        'branch' | 'commit' | 'tag'. If omitted, ADO
   *                        returns the default branch's content.
   */
  function itemUrl(ctx, path, opts) {
    const params = new URLSearchParams();
    params.set('path', normalizeFilePath(path));
    params.set('includeContent', 'true');
    params.set('api-version', API_VERSION);
    if (opts && opts.version) {
      params.set('versionDescriptor.version', opts.version);
      params.set('versionDescriptor.versionType', opts.versionType || 'branch');
    }
    return `${apiPath(ctx, true)}/git/repositories/${ctx.repoId}/items?${params.toString()}`;
  }

  // ── Path normalization ─────────────────────────────────────────────────

  /**
   * ADO requires threadContext.filePath to start with `/`. Callers
   * typically have paths without the leading slash (from DOM or user
   * input). Normalize once here so downstream code doesn't have to.
   */
  function normalizeFilePath(path) {
    if (!path) return '';
    return path.startsWith('/') ? path : '/' + path;
  }

  /**
   * Normalize the polymorphic ADO GitPullRequestChange shape into the small
   * platform contract consumed by the sidebar. ADO serializes changeType as a
   * lowercase enum in normal responses, but combined flags and casing have
   * appeared in older Server responses, so token matching is defensive.
   */
  function normalizePullRequestChange(change) {
    if (!change || typeof change !== 'object') return null;
    const item = change.item && typeof change.item === 'object' ? change.item : {};
    const path = normalizeFilePath(item.path || change.path || '');
    if (!path) return null;

    const tokens = String(change.changeType || '')
      .toLowerCase()
      .split(/[^a-z]+/)
      .filter(Boolean);
    let type = 'edit';
    if (tokens.some((token) => token === 'rename' || token === 'sourcerename' || token === 'targetrename')) {
      type = 'rename';
    } else if (tokens.includes('delete')) {
      type = 'delete';
    } else if (tokens.includes('add') || tokens.includes('undelete')) {
      type = 'add';
    } else if (tokens.includes('edit') || tokens.includes('encoding')) {
      type = 'edit';
    }

    const oldCandidate = change.originalPath || item.originalPath ||
      change.sourceServerItem || item.sourceServerItem || path;
    const oldPath = normalizeFilePath(oldCandidate);
    return {
      changeId: change.changeId,
      changeTrackingId: change.changeTrackingId,
      type,
      path,
      oldPath: type === 'rename' ? (oldPath || path) : path,
      rawChangeType: change.changeType || '',
    };
  }

  // ── System-thread filter ───────────────────────────────────────────────

  /**
   * ADO auto-generates threads for lifecycle events (branch pushes,
   * status changes, policy evaluations). They have no `threadContext`
   * (not anchored to a file) and their first comment is `commentType: "system"`.
   *
   * Adapter callers should filter these out of the user-visible thread list.
   */
  function isSystemThread(thread) {
    if (!thread) return false;
    if (thread.threadContext == null) return true;
    const first = thread.comments && thread.comments[0];
    if (first && first.commentType === 'system') return true;
    return false;
  }

  // ── HTTP wrappers ──────────────────────────────────────────────────────

  const JSON_HEADERS = { 'Content-Type': 'application/json' };

  async function _json(resp) {
    if (resp.status === 200 || resp.status === 201) {
      // Some endpoints (DELETE) return 200 with an empty body.
      const text = await resp.text();
      return text ? JSON.parse(text) : null;
    }
    // Bubble up an error with the response body so callers can diagnose.
    const body = await resp.text();
    const err = new Error(`ADO API ${resp.status}: ${body.slice(0, 300)}`);
    err.status = resp.status;
    err.body = body;
    throw err;
  }

  async function listThreads(ctx, fetchImpl) {
    fetchImpl = fetchImpl || fetch;
    const resp = await fetchImpl(threadsUrl(ctx), { credentials: 'same-origin' });
    return _json(resp);
  }

  /**
   * Fetch the PR's metadata — sourceRefName, targetRefName, iteration
   * count, lastMergeSourceCommit, etc. Used to figure out which commit /
   * branch to fetch file source from.
   */
  async function getPullRequest(ctx, fetchImpl) {
    fetchImpl = fetchImpl || fetch;
    const resp = await fetchImpl(pullRequestUrl(ctx), { credentials: 'same-origin' });
    return _json(resp);
  }

  async function listIterations(ctx, fetchImpl) {
    fetchImpl = fetchImpl || fetch;
    const resp = await fetchImpl(iterationsUrl(ctx), { credentials: 'same-origin' });
    return _json(resp);
  }

  async function getIterationChanges(ctx, iterationId, opts, fetchImpl) {
    fetchImpl = fetchImpl || fetch;
    const resp = await fetchImpl(iterationChangesUrl(ctx, iterationId, opts), {
      credentials: 'same-origin'
    });
    return _json(resp);
  }

  /**
   * Return the cumulative changed-file inventory for the latest PR iteration,
   * following ADO's nextSkip/nextTop pagination contract.
   */
  async function listPullRequestChanges(ctx, fetchImpl) {
    fetchImpl = fetchImpl || fetch;
    const data = await listIterations(ctx, fetchImpl);
    const iterations = (data && data.value) || [];
    const latest = iterations.reduce((best, item) => {
      if (!item || !Number.isFinite(Number(item.id))) return best;
      return !best || Number(item.id) > Number(best.id) ? item : best;
    }, null);
    if (!latest) return { iteration: null, changeEntries: [] };

    const changeEntries = [];
    let skip = 0;
    let top = 2000;
    let pages = 0;
    do {
      const page = await getIterationChanges(
        ctx,
        Number(latest.id),
        { compareTo: 0, top, skip },
        fetchImpl
      );
      changeEntries.push(...((page && page.changeEntries) || []));
      const nextSkip = Number(page && page.nextSkip) || 0;
      const nextTop = Number(page && page.nextTop) || 0;
      if (nextSkip <= skip || nextTop <= 0) break;
      skip = nextSkip;
      top = nextTop;
      pages++;
    } while (pages < 100);

    return { iteration: latest, changeEntries };
  }

  /**
   * Fetch the current authenticated user's identity (id, displayName,
   * uniqueName, descriptor). Cookie-authenticated like everything else.
   * The interesting field is `.authenticatedUser.id` — matches the
   * `comment.author.id` on threads posted by the current user.
   */
  async function getConnectionData(ctx, fetchImpl) {
    fetchImpl = fetchImpl || fetch;
    const resp = await fetchImpl(connectionDataUrl(ctx), { credentials: 'same-origin' });
    return _json(resp);
  }

  /** Search ADO's native IdentityPicker using the request shape captured from
   * the PR comment editor. A UID hint resolves mention tokens after reload. */
  async function searchIdentities(ctx, query, opts, fetchImpl) {
    fetchImpl = fetchImpl || fetch;
    const text = String(query || '').trim();
    if (!text) return [];
    const uid = opts && opts.queryTypeHint === 'uid';
    const body = {
      query: uid ? text.toUpperCase() : text,
      identityTypes: uid ? ['user'] : ['user', 'group'],
      operationScopes: ['ims', 'source'],
      options: { MinResults: 5, MaxResults: 40 },
      properties: IDENTITY_PICKER_PROPERTIES
    };
    if (uid) body.queryTypeHint = 'uid';
    const resp = await fetchImpl(identityPickerUrl(ctx), {
      method: 'POST',
      credentials: 'same-origin',
      headers: JSON_HEADERS,
      body: JSON.stringify(body)
    });
    return normalizeIdentityPickerResults(await _json(resp));
  }

  /**
   * Fetch a file's raw source text at a given branch/commit. ADO's items
   * endpoint returns JSON with a `content` field (when `includeContent=true`).
   * `opts` mirrors itemUrl: { version, versionType }.
   */
  async function getFileSource(ctx, path, opts, fetchImpl) {
    fetchImpl = fetchImpl || fetch;
    const url = itemUrl(ctx, path, opts);
    const resp = await fetchImpl(url, { credentials: 'same-origin' });
    if (!resp.ok) {
      const body = await resp.text();
      const err = new Error(`getFileSource ${resp.status}: ${body.slice(0, 300)}`);
      err.status = resp.status;
      throw err;
    }
    // Response may be JSON (with includeContent=true) or raw text. Try
    // JSON first; on parse failure, treat as raw.
    const text = await resp.text();
    try {
      const data = JSON.parse(text);
      // The JSON path: item metadata with a `content` string.
      if (data && typeof data.content === 'string') return data.content;
      // Otherwise, the parsed JSON isn't a single-item response — return
      // the raw text so the caller can inspect.
      return text;
    } catch {
      return text;
    }
  }

  /**
   * Create a new review thread anchored to a file line.
   * @param {object} ctx  { org, repoId, prId }
   * @param {object} opts { filePath, line, offset?, endLine?, endOffset?, content, commentType?, status? }
   */
  async function createThread(ctx, opts, fetchImpl) {
    fetchImpl = fetchImpl || fetch;
    const {
      filePath,
      line,
      offset = 1,
      endLine = line,
      endOffset = offset,
      content,
      commentType = 1,   // 1 = text
      status = 1         // 1 = active
    } = opts || {};

    const body = JSON.stringify({
      comments: [{ parentCommentId: 0, content, commentType }],
      status,
      threadContext: {
        filePath: normalizeFilePath(filePath),
        rightFileStart: { line, offset },
        rightFileEnd:   { line: endLine, offset: endOffset }
      }
    });

    const resp = await fetchImpl(threadsUrl(ctx), {
      method: 'POST',
      credentials: 'same-origin',
      headers: JSON_HEADERS,
      body
    });
    return _json(resp);
  }

  /**
   * Post a reply to an existing thread. `parentCommentId` defaults to 1
   * (the thread's root comment). Response is just the created comment,
   * not the parent thread — callers may want to re-fetch or splice.
   */
  async function reply(ctx, threadId, content, opts, fetchImpl) {
    fetchImpl = fetchImpl || fetch;
    const parentCommentId = (opts && opts.parentCommentId) || 1;
    const commentType = (opts && opts.commentType) || 1;

    const resp = await fetchImpl(commentsUrl(ctx, threadId), {
      method: 'POST',
      credentials: 'same-origin',
      headers: JSON_HEADERS,
      body: JSON.stringify({ parentCommentId, content, commentType })
    });
    return _json(resp);
  }

  /**
   * PATCH a thread's status.
   * status: 1 active, 2 fixed, 3 wontFix, 4 closed, 5 byDesign, 6 pending.
   * Returns the full updated thread.
   */
  async function setThreadStatus(ctx, threadId, status, fetchImpl) {
    fetchImpl = fetchImpl || fetch;
    const resp = await fetchImpl(threadUrl(ctx, threadId), {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: JSON_HEADERS,
      body: JSON.stringify({ status })
    });
    return _json(resp);
  }

  const resolveThread = (ctx, threadId, fetchImpl) => setThreadStatus(ctx, threadId, 2, fetchImpl);
  const unresolveThread = (ctx, threadId, fetchImpl) => setThreadStatus(ctx, threadId, 1, fetchImpl);

  /**
   * Edit a comment's content. Response is just the updated comment.
   * `lastContentUpdatedDate` gets bumped; use it to derive an "(edited)" tag.
   */
  async function editComment(ctx, threadId, commentId, content, fetchImpl) {
    fetchImpl = fetchImpl || fetch;
    const resp = await fetchImpl(commentUrl(ctx, threadId, commentId), {
      method: 'PATCH',
      credentials: 'same-origin',
      headers: JSON_HEADERS,
      body: JSON.stringify({ content })
    });
    return _json(resp);
  }

  /**
   * Soft-delete a comment. Server returns 200 with empty body.
   * The comment stays in the thread's `comments[]` with `isDeleted: true`
   * and no `content` field.
   */
  async function deleteComment(ctx, threadId, commentId, fetchImpl) {
    fetchImpl = fetchImpl || fetch;
    const resp = await fetchImpl(commentUrl(ctx, threadId, commentId), {
      method: 'DELETE',
      credentials: 'same-origin'
    });
    if (!(resp.status === 200 || resp.status === 204)) {
      const body = await resp.text();
      const err = new Error(`deleteComment ${resp.status}: ${body.slice(0, 300)}`);
      err.status = resp.status;
      throw err;
    }
    return { deleted: true };
  }

  // ── Public API ─────────────────────────────────────────────────────────

  return {
    // Constants
    API_VERSION,
    IDENTITY_PICKER_API_VERSION,

    // URL / context helpers
    parsePRUrl,
    resolveIds,
    normalizeFilePath,
    threadsUrl,
    threadUrl,
    commentsUrl,
    commentUrl,
    pullRequestUrl,
    iterationsUrl,
    iterationChangesUrl,
    connectionDataUrl,
    identityPickerUrl,
    itemUrl,

    // Predicates / normalizers
    isSystemThread,
    normalizePullRequestChange,
    normalizeIdentityPickerResults,

    // Endpoint wrappers (all cookie-authenticated)
    listThreads,
    getPullRequest,
    listIterations,
    getIterationChanges,
    listPullRequestChanges,
    getConnectionData,
    searchIdentities,
    getFileSource,
    createThread,
    reply,
    setThreadStatus,
    resolveThread,
    unresolveThread,
    editComment,
    deleteComment
  };
});
