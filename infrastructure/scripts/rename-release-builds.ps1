param(
  [string]$ReleaseDir = "target/release"
)

$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
if (-not [System.IO.Path]::IsPathRooted($ReleaseDir)) {
  $ReleaseDir = Join-Path $root $ReleaseDir
}

$bundleNsis = Join-Path $ReleaseDir "bundle/nsis"
$bundleMsi  = Join-Path $ReleaseDir "bundle/msi"

function Get-MaxRl {
  $max = 0
  foreach ($dir in @($bundleNsis, $bundleMsi, $ReleaseDir)) {
    if (-not (Test-Path -LiteralPath $dir)) { continue }
    Get-ChildItem -LiteralPath $dir -File -ErrorAction SilentlyContinue | ForEach-Object {
      if ($_.Name -match '^rl(\d+)(?:-setup|-app)?\.(exe|msi)$') {
        $n = [int]$Matches[1]
        if ($n -gt $max) { $max = $n }
      }
    }
  }
  return $max
}

$max = Get-MaxRl
$renamed = @()

# Rename new setup EXEs (oldest -> newest) to rlN-setup.exe.
# For each setup, pair the closest unrenamed MSI and the newest unrenamed raw app exe.
if (Test-Path -LiteralPath $bundleNsis) {
  $newSetups = Get-ChildItem -LiteralPath $bundleNsis -File -Filter *.exe |
    Where-Object { $_.Name -notmatch '^rl\d+-setup\.exe$' } |
    Sort-Object LastWriteTime, Name
  foreach ($f in $newSetups) {
    $max++
    $newName = "rl$max-setup.exe"
    $target = Join-Path $bundleNsis $newName
    if (Test-Path -LiteralPath $target) { throw "Target already exists: $target" }
    Rename-Item -LiteralPath $f.FullName -NewName $newName
    $renamed += "setup: $($f.Name) -> $newName"

    if (Test-Path -LiteralPath $bundleMsi) {
      $msi = Get-ChildItem -LiteralPath $bundleMsi -File -Filter *.msi |
        Where-Object { $_.Name -notmatch '^rl\d+\.msi$' } |
        Sort-Object @{Expression = { [math]::Abs(($_.LastWriteTime - $f.LastWriteTime).TotalSeconds) } }, LastWriteTime |
        Select-Object -First 1
      if ($msi) {
        $msiNew = "rl$max.msi"
        $msiTarget = Join-Path $bundleMsi $msiNew
        if (Test-Path -LiteralPath $msiTarget) { throw "Target already exists: $msiTarget" }
        Rename-Item -LiteralPath $msi.FullName -NewName $msiNew
        $renamed += "msi: $($msi.Name) -> $msiNew"
      }
    }

    $raw = Get-ChildItem -LiteralPath $ReleaseDir -File -Filter *.exe -ErrorAction SilentlyContinue |
      Where-Object { $_.Name -notmatch '^rl\d+-app\.exe$' } |
      Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if ($raw) {
      $rawNew = "rl$max-app.exe"
      $rawTarget = Join-Path $ReleaseDir $rawNew
      if (-not (Test-Path -LiteralPath $rawTarget)) {
        Rename-Item -LiteralPath $raw.FullName -NewName $rawNew
        $renamed += "app: $($raw.Name) -> $rawNew"
      }
    }
  }
}

# Handle MSI-only leftovers (no matching setup).
if (Test-Path -LiteralPath $bundleMsi) {
  $leftMsis = Get-ChildItem -LiteralPath $bundleMsi -File -Filter *.msi |
    Where-Object { $_.Name -notmatch '^rl\d+\.msi$' } |
    Sort-Object LastWriteTime, Name
  foreach ($f in $leftMsis) {
    $max++
    $newName = "rl$max.msi"
    Rename-Item -LiteralPath $f.FullName -NewName $newName
    $renamed += "msi: $($f.Name) -> $newName"
  }
}

# Handle raw app exe leftover (no setup/msi pair).
$rawLeft = Get-ChildItem -LiteralPath $ReleaseDir -File -Filter *.exe -ErrorAction SilentlyContinue |
  Where-Object { $_.Name -notmatch '^rl\d+-app\.exe$' } |
  Sort-Object LastWriteTime, Name
foreach ($f in $rawLeft) {
  $n = $max
  $target = Join-Path $ReleaseDir "rl$n-app.exe"
  if (Test-Path -LiteralPath $target) { $max++; $n = $max; $target = Join-Path $ReleaseDir "rl$n-app.exe" }
  Rename-Item -LiteralPath $f.FullName -NewName ("rl$n-app.exe")
  $renamed += "app: $($f.Name) -> rl$n-app.exe"
}

if ($renamed.Count -eq 0) {
  Write-Output "No new release artifacts to rename. Current max rl=$max"
} else {
  $renamed | ForEach-Object { Write-Output $_ }
  Write-Output "Done. Current max rl=$max"
}
