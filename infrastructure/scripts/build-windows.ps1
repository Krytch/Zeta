<#
.SYNOPSIS
Reproducible Windows build for CP Learning Studio (Tauri 2 + React + Rust).

.DESCRIPTION
Runs prerequisite checks, installs pinned npm dependencies, verifies TypeScript and
Rust tests, builds the offline frontend, then produces NSIS/MSI installers and an
optional portable ZIP. Every step is real: failures stop the script.

.PARAMETER SkipInstall
Skip npm ci (use when dependencies are already installed).

.PARAMETER SkipTests
Skip typecheck and test suites (not recommended; mainly for quick UI iteration).

.PARAMETER NoMsi
Build only the NSIS installer (useful when WiX Toolset v3 is unavailable).

.PARAMETER Portable
Also create a portable ZIP next to the installers.

.EXAMPLE
powershell -NoProfile -ExecutionPolicy Bypass -File infrastructure/scripts/build-windows.ps1 -Portable
#>
param(
  [switch]$SkipInstall,
  [switch]$SkipTests,
  [switch]$NoMsi,
  [switch]$Portable
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
Set-Location $root

function Assert-Command([string]$name) {
  if (-not (Get-Command $name -ErrorAction SilentlyContinue)) {
    throw "Required command '$name' was not found on PATH."
  }
}

function Find-Vcvars64 {
  $fromEnv = $env:VCVARS64
  if ($fromEnv -and (Test-Path $fromEnv)) { return $fromEnv }

  $vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
  if (Test-Path $vswhere) {
    $found = & $vswhere -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 `
      -property installationPath 2>$null | Select-Object -First 1
    if ($found) {
      $candidate = Join-Path $found 'VC\Auxiliary\Build\vcvars64.bat'
      if (Test-Path $candidate) { return $candidate }
    }
  }

  $default = 'C:\Program Files\Microsoft Visual Studio\18\Community\VC\Auxiliary\Build\vcvars64.bat'
  if (Test-Path $default) { return $default }
  throw 'vcvars64.bat not found. Install Visual Studio 2022/2026 C++ build tools or set VCVARS64 to its full path.'
}

function Invoke-WithMsvc([string]$script) {
  $vcvars = Find-Vcvars64
  $command = 'call "' + $vcvars + '" >nul && ' + $script
  & cmd.exe /c $command
  if ($LASTEXITCODE -ne 0) { throw "Command failed: $script" }
}

Assert-Command 'node'
Assert-Command 'npm'
Assert-Command 'cargo'
Assert-Command 'python'
$vcvarsPath = Find-Vcvars64
Write-Host "Using MSVC environment: $vcvarsPath"

if (-not $SkipInstall) {
  Write-Host '== Installing pinned npm dependencies =='
  & npm ci --no-audit --no-fund
  if ($LASTEXITCODE -ne 0) {
    throw 'npm ci failed. If esbuild postinstall was blocked, run: npm approve-scripts esbuild --allow-scripts-pin'
  }
}

Write-Host '== Generating deterministic placeholder icons =='
& python infrastructure/scripts/generate-icons.py
if ($LASTEXITCODE -ne 0) { throw 'Icon generation failed.' }

if (-not $SkipTests) {
  Write-Host '== Typecheck and TypeScript tests =='
  & npm run typecheck
  if ($LASTEXITCODE -ne 0) { throw 'TypeScript typecheck failed.' }
  & npm run test:ts
  if ($LASTEXITCODE -ne 0) { throw 'TypeScript tests failed.' }
  & npm run lint
  if ($LASTEXITCODE -ne 0) { throw 'Lint failed.' }
  & npm run format:check
  if ($LASTEXITCODE -ne 0) { throw 'Format check failed.' }

  Write-Host '== Firebase Cloud Function build =='
  & npm ci --prefix infrastructure/firebase/functions --no-audit --no-fund
  if ($LASTEXITCODE -ne 0) { throw 'Cloud Function dependency install failed.' }
  & npm run build --prefix infrastructure/firebase/functions
  if ($LASTEXITCODE -ne 0) { throw 'Cloud Function build failed.' }

  Write-Host '== Rust tests (real g++ integration included) =='
  Invoke-WithMsvc 'cargo test -p native-core'
}

Write-Host '== Offline frontend bundle =='
& npm run build:web
if ($LASTEXITCODE -ne 0) { throw 'Frontend build failed.' }

$bundles = 'nsis'
if (-not $NoMsi) { $bundles = 'nsis,msi' }
Write-Host "== Tauri release bundles: $bundles =="
Push-Location (Join-Path $root 'apps\desktop')
try {
  Invoke-WithMsvc ('npx tauri build --bundles ' + $bundles)
} finally {
  Pop-Location
}

$releaseExe = Join-Path $root 'target\release\cp-learning-studio.exe'
if (-not (Test-Path $releaseExe)) { throw "Expected binary missing: $releaseExe" }
Write-Host "Built executable: $releaseExe"

New-Item -ItemType Directory -Path (Join-Path $root 'artifacts') -Force | Out-Null
$exeArtifact = Join-Path $root 'artifacts\cp-learning-studio.exe'
Copy-Item $releaseExe $exeArtifact -Force
Write-Host "Standalone executable: $exeArtifact"

$webDist = Join-Path $root 'apps\desktop\dist'
if (Test-Path $webDist) {
  $webZip = Join-Path $root 'artifacts\cp-learning-studio-web.zip'
  if (Test-Path $webZip) { Remove-Item $webZip -Force }
  Compress-Archive -Path (Join-Path $webDist '*') -DestinationPath $webZip -CompressionLevel Optimal
  Write-Host "Web ZIP: $webZip"
}

if ($Portable) {
  $portableRoot = Join-Path $root 'artifacts\portable'
  $portableData = Join-Path $portableRoot 'cp-learning-studio'
  if (Test-Path $portableRoot) { Remove-Item $portableRoot -Recurse -Force }
  New-Item -ItemType Directory -Path $portableData -Force | Out-Null
  Copy-Item $releaseExe (Join-Path $portableData 'cp-learning-studio.exe')
  New-Item -ItemType File -Path (Join-Path $portableData 'portable-mode') -Force | Out-Null
  New-Item -ItemType Directory -Path (Join-Path $portableData 'data') -Force | Out-Null
  @(
    'CP Learning Studio - portable mode',
    'All SQLite data, notes and projects are stored next to this executable in .\data.',
    'C++ compilation uses the compiler configured in the Toolchain screen (MSYS2 UCRT64 recommended).',
    'Remove the portable-mode file to use the normal per-user application data directory.'
  ) | Set-Content -Path (Join-Path $portableData 'README.txt') -Encoding UTF8

  $zipPath = Join-Path $root 'artifacts\cp-learning-studio-portable.zip'
  if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
  Compress-Archive -Path $portableData -DestinationPath $zipPath -CompressionLevel Optimal
  Write-Host "Portable ZIP: $zipPath"
}

Write-Host '== Artifacts =='
Get-ChildItem (Join-Path $root 'target\release\bundle') -Recurse -File -ErrorAction SilentlyContinue |
  Where-Object { $_.Extension -in '.exe', '.msi', '.zip' } |
  ForEach-Object { Write-Host $_.FullName }

Write-Host '== Renaming release artifacts (rlN scheme) =='
& (Join-Path $PSScriptRoot 'rename-release-builds.ps1') -ReleaseDir (Join-Path $root 'target\release')
if ($LASTEXITCODE -ne 0) { throw 'Release artifact rename failed.' }

$checksumSources = @(
  $exeArtifact,
  (Join-Path $root 'artifacts\cp-learning-studio-web.zip'),
  (Join-Path $root 'artifacts\cp-learning-studio-portable.zip')
) + @(Get-ChildItem (Join-Path $root 'target\release\bundle') -Recurse -File -Include '*.exe', '*.msi' -ErrorAction SilentlyContinue |
  ForEach-Object { $_.FullName })
$checksumPath = Join-Path $root 'artifacts\SHA256SUMS.txt'
$checksumSources |
  Where-Object { Test-Path -LiteralPath $_ } |
  ForEach-Object {
    $hash = (Get-FileHash -LiteralPath $_ -Algorithm SHA256).Hash.ToLowerInvariant()
    "$hash  $(Split-Path -Leaf $_)"
  } | Set-Content -Path $checksumPath -Encoding utf8
Write-Host "Checksums: $checksumPath"
Write-Host 'Build completed.'
