# Usage:  .\scripts\package.ps1 [-Target github|ado] [-Output path/to/package.zip]
#
# Builds a publish-ready zip for Chrome Web Store / Edge Add-ons.
# Pass -Firefox for the selected target's separate Firefox desktop AMO package.
#
# Runs dev-sync.ps1 first to ensure the target folder has the latest
# shared src/lib/*.js, target adapter, target privacy policy, and GitHub changelog mirrored in, then packages
# extensions/<target>/ so the zip contents are exactly what Chrome sees
# when the folder is dev-loaded.
#
# See docs/PUBLISHING.md for the surrounding workflow.

param(
  [ValidateSet('github', 'ado')]
  [string]$Target = 'github',
  [string]$Output,
  [switch]$Firefox
)

if ($Firefox) {
  $webExt = Get-Command web-ext -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
  if (-not $webExt) {
    throw 'Firefox packaging requires Mozilla web-ext on PATH. See docs/PUBLISHING.md.'
  }
}

$root = Split-Path -Parent $PSScriptRoot
$targetDir = Join-Path $root "extensions\$Target"

if (-not (Test-Path $targetDir)) {
  Write-Error "Target folder does not exist: $targetDir"
  exit 1
}

# Refresh mirrored files (src/lib, PRIVACY.md) before packaging.
& (Join-Path $PSScriptRoot 'dev-sync.ps1') -Target $Target
if (-not $?) {
  Write-Error "dev-sync.ps1 failed"
  exit 1
}

Push-Location $targetDir
try {
  $manifest = Get-Content "manifest.json" -Raw -Encoding UTF8 | ConvertFrom-Json

  if (-not $Output) {
    if ($Firefox) {
      $firefoxDir = if ($Target -eq 'ado') { 'releases\firefox\ado' } else { 'releases\firefox' }
      $artifactStem = if ($Target -eq 'ado') { 'rdc-firefox-ado' } else { 'rdc-firefox' }
      $Output = Join-Path $root "$firefoxDir\$($manifest.version)\$artifactStem-$($manifest.version).zip"
    } else {
      # Preserve the established Chromium artifact names.
      $artifactStem = if ($Target -eq 'github') { 'rdc' } else { "rdc-$Target" }
      $Output = Join-Path $root "$artifactStem-$($manifest.version).zip"
    }
  } elseif (-not [System.IO.Path]::IsPathRooted($Output)) {
    # Relative -Output paths resolve against the repo root, not the target folder.
    $Output = Join-Path $root $Output
  }

  # Everything Chrome / Edge expects at the zip top level.
  #   manifest.json / content.js / styles.css / icons/  ← physically moved here
  #   src/lib/*.js / PRIVACY.md                          ← mirrored by dev-sync
  $include = @(
    "manifest.json",
    "content.js",
    "styles.css",
    "src",
    "icons",
    "PRIVACY.md"
  ) | Where-Object { Test-Path $_ }

  if ($Target -eq 'github') {
    foreach ($releaseFile in @("releaseNotes.js", "changelogData.js")) {
      if (-not (Test-Path $releaseFile)) { throw "GitHub $releaseFile is missing" }
      $include += $releaseFile
    }
  }

  if ($Firefox) {
    $stage = Join-Path ([IO.Path]::GetTempPath()) "rdc-firefox-$([guid]::NewGuid())"
    New-Item -ItemType Directory -Path $stage -ErrorAction Stop | Out-Null
    try {
      Copy-Item -LiteralPath $include -Destination $stage -Recurse -ErrorAction Stop
      if ($Target -eq 'ado') {
        $manifest | Add-Member -NotePropertyName browser_specific_settings -NotePropertyValue @{
          gecko = [ordered]@{
            id = 'markdown-pr-ado@chienyuanchang'
            strict_min_version = '140.0'
            data_collection_permissions = @{
              required = @('websiteContent', 'browsingActivity', 'personalCommunications', 'personallyIdentifyingInfo')
            }
          }
        }
      } else {
        # Firefox's consent does not replace GitHub's separate online voice opt-in.
        $manifest.browser_specific_settings.gecko.data_collection_permissions.required = @(
          'websiteContent', 'browsingActivity', 'personalCommunications'
        )
      }
      $manifestJson = $manifest | ConvertTo-Json -Depth 20
      [IO.File]::WriteAllText((Join-Path $stage 'manifest.json'), $manifestJson)

      & $webExt.Source lint --source-dir $stage --boring
      if ($LASTEXITCODE -ne 0) { throw "web-ext lint failed (exit $LASTEXITCODE)." }
      & $webExt.Source build --source-dir $stage --artifacts-dir (Split-Path -Parent $Output) --filename (Split-Path -Leaf $Output) --overwrite-dest
      if ($LASTEXITCODE -ne 0) { throw "web-ext build failed (exit $LASTEXITCODE)." }
    } finally {
      Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction Stop
    }
  } else {
    if (Test-Path -LiteralPath $Output) { Remove-Item -LiteralPath $Output }
    Compress-Archive -Path $include -DestinationPath $Output -Force
  }

  $size = (Get-Item $Output).Length
  Write-Host "Built $Output ($([math]::Round($size / 1KB, 1)) KB) from extensions\$Target"
  Write-Host "  Contents:" -ForegroundColor DarkGray
  $include | ForEach-Object { Write-Host "    $_" -ForegroundColor DarkGray }
}
finally {
  Pop-Location
}
