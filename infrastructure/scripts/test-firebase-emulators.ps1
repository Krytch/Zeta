param(
  [string]$JavaHome = ""
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)

if ($JavaHome) {
  if (-not (Test-Path (Join-Path $JavaHome "bin\java.exe"))) {
    throw "JavaHome does not contain bin\\java.exe: $JavaHome"
  }
  $env:JAVA_HOME = $JavaHome
  $env:PATH = "$JavaHome\bin;$env:PATH"
}

$javaCommand = Get-Command java -ErrorAction SilentlyContinue
if (-not $javaCommand) {
  throw "Java 11+ is required for the Firebase emulators. Set JAVA_HOME or pass -JavaHome."
}

# java -version writes to stderr; keep that from tripping $ErrorActionPreference.
$previousPreference = $ErrorActionPreference
$ErrorActionPreference = "Continue"
try {
  $versionText = (& java -version 2>&1 | Out-String)
}
finally {
  $ErrorActionPreference = $previousPreference
}
$match = [regex]::Match($versionText, 'version\s+"(?:1\.)?(\d+)')
if (-not $match.Success) {
  throw "Could not parse Java version from: $versionText"
}
$major = [int]$match.Groups[1].Value
if ($major -lt 11) {
  throw "Java 11+ is required (found major $major). Set -JavaHome to a newer JRE/JDK."
}

Push-Location $root
try {
  & npm run test:emulators
  if ($LASTEXITCODE -ne 0) { throw "Firebase emulator tests failed." }
}
finally {
  Pop-Location
}
