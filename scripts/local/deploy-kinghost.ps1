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
  Copy-Item run.py, requirements.txt (Join-Path $staging ".")
  Copy-Item deploy\kinghost\site-bomfim.htaccess (Join-Path $staging ".htaccess")
  New-Item -ItemType Directory -Path (Join-Path $staging "deploy\systemd") -Force | Out-Null
  Copy-Item deploy\systemd\bomfim-site-api.service.example (Join-Path $staging "deploy\systemd\")

  $tar = Join-Path $env:TEMP "site-bomfim-deploy.tgz"
  if (Test-Path $tar) { Remove-Item $tar }
  tar -czf $tar -C $staging .

  Write-Host "Enviando pacote para KingHost ($RemoteDir)..."
  $py = Join-Path $root "scripts\local\ssh-run-kinghost.py"
  python $py "mkdir -p $RemoteDir && cd $RemoteDir && pwd"

  $sshEnv = & (Join-Path $PSScriptRoot "read-ssh-env.ps1")
  $key = $sshEnv.KeyPath
  $target = $sshEnv.Tunnel
  if (-not $target) { $target = "$($sshEnv.User)@$($sshEnv.Host)" }
  $port = if ($sshEnv.Port) { $sshEnv.Port } else { "22" }

  scp -P $port -i $key $tar "${target}:${RemoteDir}/deploy.tgz"
  python $py "cd $RemoteDir && tar -xzf deploy.tgz && rm -f deploy.tgz && python3 -m venv .venv 2>/dev/null || true && .venv/bin/pip install -r requirements.txt -q && chmod +x scripts/server/*.sh 2>/dev/null || true"
  Write-Host "OK. Reinicie a API no servidor: systemctl --user restart bomfim-site-api (ou run.py --api-only)."
} finally {
  Pop-Location
}