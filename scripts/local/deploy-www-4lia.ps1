# Publica somente dist/ no espelho www.4lia.com.br (conta/host separados do usuario bomfim).
# Defina no .env:
#   BOMFIM_WWW_SSH_TUNNEL=usuario@host-da-4lia
#   BOMFIM_WWW_SSH_PASSWORD=...  (ou BOMFIM_WWW_SSH_KEY)
#   BOMFIM_WWW_WEB_ROOT=~/htdocs/.../site-bomfim
param()

$ErrorActionPreference = "Stop"
$root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$envFile = Join-Path $root ".env"
if (-not (Test-Path $envFile)) { throw "Arquivo .env ausente." }

function Get-EnvVal([string]$key) {
  foreach ($line in Get-Content $envFile) {
    if ($line -match "^\s*$([regex]::Escape($key))=(.*)$") { return $Matches[1].Trim().Trim('"') }
  }
  return ""
}

$tunnel = Get-EnvVal "BOMFIM_WWW_SSH_TUNNEL"
$webRoot = Get-EnvVal "BOMFIM_WWW_WEB_ROOT"
if (-not $tunnel -or -not $webRoot) {
  Write-Host @"

BOMFIM_WWW_SSH_TUNNEL e BOMFIM_WWW_WEB_ROOT nao estao no .env.
O deploy:kinghost atualiza https://bomfim-v2.4lia.com.br/site-bomfim/
O espelho https://www.4lia.com.br/site-bomfim/ fica na conta KingHost da 4lia (Cloudflare).

Adicione no .env o SSH e a pasta publica do espelho e rode de novo:
  npm run deploy:www-4lia

"@
  exit 1
}

Push-Location $root
try {
  Write-Host "npm run build..."
  npm run build
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

  $tar = Join-Path $env:TEMP "site-bomfim-www-dist.tgz"
  if (Test-Path $tar) { Remove-Item $tar }
  tar -czf $tar -C dist .

  $py = Join-Path $root "scripts\local\ssh-run-kinghost.py"
  $env:BOMFIM_SSH_TUNNEL = $tunnel
  $env:BOMFIM_SSH_PASSWORD = Get-EnvVal "BOMFIM_WWW_SSH_PASSWORD"
  $wwwKey = Get-EnvVal "BOMFIM_WWW_SSH_KEY"
  if ($wwwKey) { $env:BOMFIM_SSH_KEY = $wwwKey } else { Remove-Item Env:BOMFIM_SSH_KEY -ErrorAction SilentlyContinue }
  $env:BOMFIM_SSH_HOST = ""
  $env:BOMFIM_SSH_USER = ""

  $scp = Join-Path $root "scripts\local\scp-kinghost.py"
  $webTar = "$($webRoot.TrimEnd('/'))/www-dist.tgz"
  python $py "mkdir -p $webRoot"
  python $scp $tar $webTar
  python $py "cd $webRoot && tar -xzf www-dist.tgz && rm -f www-dist.tgz"
  if (Test-Path (Join-Path $root "deploy\kinghost\site-bomfim.htaccess")) {
    python $scp (Join-Path $root "deploy\kinghost\site-bomfim.htaccess") "$webRoot/.htaccess"
  }
  Write-Host "OK: espelho publicado em $webRoot (https://www.4lia.com.br/site-bomfim/)"
} finally {
  Pop-Location
}