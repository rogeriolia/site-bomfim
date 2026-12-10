# Build local + envia artefatos para ~/site-bomfim na KingHost (usuário bomfim).
param(
  [string]$RemoteDir = "~/site-bomfim"
)

$ErrorActionPreference = "Stop"
$root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Push-Location $root
try {
  Write-Host "npm run build..."
  npm run build
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

  $staging = Join-Path $env:TEMP "site-bomfim-deploy"
  if (Test-Path $staging) { Remove-Item -Recurse -Force $staging }
  New-Item -ItemType Directory -Path $staging | Out-Null

  Copy-Item -Recurse dist (Join-Path $staging "dist")
  Copy-Item -Recurse backend (Join-Path $staging "backend")
  Copy-Item -Recurse api (Join-Path $staging "api")
  New-Item -ItemType Directory -Path (Join-Path $staging "scripts\server") -Force | Out-Null
  Copy-Item scripts\server\*.sh (Join-Path $staging "scripts\server\")
  Copy-Item scripts\server\apply-mysql-003.py (Join-Path $staging "scripts\server\")
  Copy-Item run.py, requirements.txt (Join-Path $staging ".")
  Copy-Item deploy\kinghost\site-bomfim.htaccess (Join-Path $staging ".htaccess")
  New-Item -ItemType Directory -Path (Join-Path $staging "deploy\systemd") -Force | Out-Null
  Copy-Item deploy\systemd\bomfim-site-api.service.example (Join-Path $staging "deploy\systemd\")
  Copy-Item deploy\systemd\bomfim-site-api.user.service.example (Join-Path $staging "deploy\systemd\")

  $tar = Join-Path $env:TEMP "site-bomfim-deploy.tgz"
  if (Test-Path $tar) { Remove-Item $tar }
  tar -czf $tar -C $staging .

  Write-Host "Enviando pacote para KingHost ($RemoteDir)..."
  $py = Join-Path $root "scripts\local\ssh-run-kinghost.py"
  python $py "mkdir -p $RemoteDir && cd $RemoteDir && pwd"

  $scp = Join-Path $root "scripts\local\scp-kinghost.py"
  python $scp $tar "$RemoteDir/deploy.tgz"
  if ($LASTEXITCODE -ne 0) { throw "Falha ao enviar deploy.tgz (SCP/SFTP)." }
  $webRoot = $env:BOMFIM_WEB_ROOT
  if (-not $webRoot) { $webRoot = "~/htdocs/bomfim-v2.4lia.com.br/site-bomfim" }

  python $py @"
cd $RemoteDir && tar -xzf deploy.tgz && rm -f deploy.tgz && \
bash scripts/server/ensure-python-venv.sh && \
chmod +x scripts/server/*.sh 2>/dev/null || true && \
bash scripts/server/publish-static-kinghost.sh && \
(systemctl --user stop bomfim-site-api 2>/dev/null || true) && \
(timeout 45 .venv/bin/python scripts/server/apply-mysql-003.py || true) && \
(systemctl --user start bomfim-site-api 2>/dev/null || true)
"@
  if ($LASTEXITCODE -ne 0) { throw "Falha na extracao/config no servidor." }

  python $py "systemctl --user restart bomfim-site-api 2>/dev/null || true; systemctl --user is-active bomfim-site-api 2>/dev/null || true"
  Write-Host "OK. Codigo em $RemoteDir ; site publico em $webRoot"
  Write-Host "Se primeira vez: configure ~/site-bomfim/.env e rode install-api-user-service.sh no servidor."
} finally {
  Pop-Location
}