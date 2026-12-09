# Compat: redireciona para publish-production.ps1 (servidor KingHost).
& (Join-Path $PSScriptRoot "publish-production.ps1") @args
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }