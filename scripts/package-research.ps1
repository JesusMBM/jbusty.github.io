# Generate research guides and package them into dist with the Rust packager.
$ErrorActionPreference = 'Stop'
$cargoHome = Join-Path $env:USERPROFILE '.cargo\bin'
$env:PATH = "$cargoHome;$env:PATH"
$root = Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
    cargo run -q -p research-pack -- @args
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} finally {
    Pop-Location
}
