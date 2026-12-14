# Build local + envia artefatos para ~/site-bomfim na KingHost (usuário bomfim).
param(
  [string]$RemoteDir = "~/site-bomfim",
  [switch]$Production,
  [switch]$RequireWwwMirror
)

$ErrorActionPreference = "Stop"
$root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$envFile = Join-Path $root ".env"

function Set-DeploySshFromEnvFile {
  foreach ($line in Get-Content $envFile -ErrorAction SilentlyContinue) {
    if ($line -match '^\s*#' -or $line -notmatch '=') { continue }
    if ($line -match '^\s*BOMFIM_SSH_TUNNEL=(.+)$') { $env:BOMFIM_SSH_TUNNEL = $Matches[1].Trim().Trim('"') }
    elseif ($line -match '^\s*BOMFIM_SSH_USER=(.+)$') { $env:BOMFIM_SSH_USER = $Matches[1].Trim().Trim('"') }
    elseif ($line -match '^\s*BOMFIM_SSH_HOST=(.+)$') { $env:BOMFIM_SSH_HOST = $Matches[1].Trim().Trim('"') }
    elseif ($line -match '^\s*BOMFIM_SSH_PASSWORD=(.+)$') { $env:BOMFIM_SSH_PASSWORD = $Matches[1].Trim().Trim('"') }
    elseif ($line -match '^\s*BOMFIM_SSH_PORT=(.+)$') { $env:BOMFIM_SSH_PORT = $Matches[1].Trim().Trim('"') }
  }
}

Push-Location $root
try {
  if (Test-Path $envFile) { Set-DeploySshFromEnvFile }
  if ($Production) {
    $env:VITE_PUBLIC_INDEXING = "true"
    Write-Host "npm run build (VITE_PUBLIC_INDEXING=true)..."
  } else {
    Remove-Item Env:VITE_PUBLIC_INDEXING -ErrorAction SilentlyContinue
    Write-Host "npm run build..."
  }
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
  Copy-Item scripts\server\kinghost-front-8090.py (Join-Path $staging "scripts\server\")
  Copy-Item scripts\server\verify-live-deploy.sh (Join-Path $staging "scripts\server\")
  Copy-Item scripts\server\diagnose-public-path.sh (Join-Path $staging "scripts\server\")
  Copy-Item scripts\server\apply-mysql-003.py (Join-Path $staging "scripts\server\")
  Copy-Item scripts\server\apply-mysql-004.py (Join-Path $staging "scripts\server\")
  Copy-Item scripts\server\verify-lead-attribution-remote.py (Join-Path $staging "scripts\server\") -ErrorAction SilentlyContinue
  Copy-Item run.py, requirements.txt (Join-Path $staging ".")
  New-Item -ItemType Directory -Path (Join-Path $staging "deploy\kinghost") -Force | Out-Null
  Copy-Item deploy\kinghost\site-bomfim.htaccess (Join-Path $staging ".htaccess")
  Copy-Item deploy\kinghost\htdocs-root.htaccess (Join-Path $staging "deploy\kinghost\")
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
  $mirrorRoot = $env:BOMFIM_MIRROR_WEB_ROOT
  if (-not $mirrorRoot) {
    foreach ($line in Get-Content (Join-Path $root ".env") -ErrorAction SilentlyContinue) {
      if ($line -match '^\s*BOMFIM_MIRROR_WEB_ROOT=(.+)$') {
        $mirrorRoot = $Matches[1].Trim().Trim('"')
        break
      }
    }
  }

  $remoteExtras = ""
  if ($mirrorRoot) {
    $escapedMirror = $mirrorRoot -replace "'", "'\''"
    $remoteExtras = " && export BOMFIM_MIRROR_WEB_ROOT='$escapedMirror' && bash scripts/server/publish-static-mirror.sh"
  }

  python $py @"
cd $RemoteDir && tar -xzf deploy.tgz && rm -f deploy.tgz && \
bash scripts/server/ensure-python-venv.sh && \
chmod +x scripts/server/*.sh 2>/dev/null || true && \
bash scripts/server/publish-static-kinghost.sh && \
bash scripts/server/verify-live-deploy.sh && \
if sudo -n true 2>/dev/null && [[ -d /opt/site-bomfim/dist ]]; then sudo -n rsync -a --delete dist/ /opt/site-bomfim/dist/ && echo ok: /opt/site-bomfim/dist; else echo 'aviso: /opt/site-bomfim/dist nao atualizado (sem sudo) — trafego nginx deve usar htdocs ou :8090'; fi$remoteExtras && \
(systemctl --user stop bomfim-site-api 2>/dev/null || true) && \
(timeout 45 .venv/bin/python scripts/server/apply-mysql-003.py || true) && \
(timeout 45 .venv/bin/python scripts/server/apply-mysql-004.py || true) && \
(timeout 30 .venv/bin/python scripts/server/verify-lead-attribution-remote.py 2>/dev/null || true) && \
(systemctl --user start bomfim-site-api 2>/dev/null || true)
"@
  if ($LASTEXITCODE -ne 0) { throw "Falha na extracao/config no servidor." }

  python $py "systemctl --user restart bomfim-site-api 2>/dev/null || true; systemctl --user restart bomfim-front-8090 2>/dev/null || true; systemctl --user is-active bomfim-site-api 2>/dev/null || true; systemctl --user is-active bomfim-front-8090 2>/dev/null || true"
  Write-Host "OK. Codigo em $RemoteDir ; site publico em $webRoot"

  $cfRedirect = Join-Path $PSScriptRoot "cloudflare-redirect-www.ps1"
  if (Test-Path $cfRedirect) { & $cfRedirect }

  $wwwFtpHost = ""
  foreach ($line in Get-Content $envFile -ErrorAction SilentlyContinue) {
    if ($line -match '^\s*BOMFIM_WWW_FTP_HOST=(.+)$') { $wwwFtpHost = $Matches[1].Trim().Trim('"'); break }
  }
  $wwwSftp = Join-Path $root "scripts\local\publish-www-kinghost-sftp.py"
  if ($wwwFtpHost -and (Test-Path $wwwSftp)) {
    python $wwwSftp
    if ($LASTEXITCODE -eq 0) { Write-Host "Espelho www atualizado via SFTP KingHost." }
  }

  $skipWww = $env:BOMFIM_SKIP_WWW_VERIFY -eq '1'
  $verifyWww = Join-Path $PSScriptRoot "verify-www-mirror.ps1"
  if (-not $skipWww -and (Test-Path $verifyWww)) {
  $wwwOk = $false
    & $verifyWww
    if ($LASTEXITCODE -eq 0) { $wwwOk = $true }
    if (-not $wwwOk) {
      $wwwTunnel = ""
      foreach ($line in Get-Content $envFile -ErrorAction SilentlyContinue) {
        if ($line -match '^\s*BOMFIM_WWW_SSH_TUNNEL=(.+)$') { $wwwTunnel = $Matches[1].Trim().Trim('"'); break }
      }
      if ($wwwTunnel) {
        Write-Host "Tentando npm run deploy:www-4lia (espelho www)..."
        npm run deploy:www-4lia
        if ($LASTEXITCODE -eq 0) { & $verifyWww; if ($LASTEXITCODE -eq 0) { $wwwOk = $true } }
      }
    }
    if (-not $wwwOk) {
      $wwwRedirect = Join-Path $root "scripts\local\publish-www-redirect-kinghost-sftp.py"
      if ($wwwFtpHost -and (Test-Path $wwwRedirect)) {
        Write-Host "Tentando redirect-only no espelho www (index + .htaccess)..."
        python $wwwRedirect
        if ($LASTEXITCODE -eq 0) {
          & $verifyWww
          if ($LASTEXITCODE -eq 0) { $wwwOk = $true }
        }
      }
    }
    if (-not $wwwOk) {
      Write-Host ""
      Write-Host "AVISO: bomfim-v2 OK, mas www.4lia.com.br ainda serve build antigo (admin CRM desatualizado no www)." -ForegroundColor Yellow
      Write-Host "  Admin atualizado: https://bomfim-v2.4lia.com.br/site-bomfim/admin/site" -ForegroundColor Yellow
      Write-Host "  Para corrigir o www: BOMFIM_CF_API_TOKEN e rode deploy de novo, ou BOMFIM_WWW_FTP_* + npm run deploy:www-redirect" -ForegroundColor Yellow
      Write-Host "  Guia: docs/backend/www-4lia-espelho.md" -ForegroundColor Yellow
      if ($RequireWwwMirror) {
        throw "Deploy bomfim-v2 concluido; espelho www ainda desatualizado."
      }
    }
  }

  Write-Host "Se primeira vez: configure ~/site-bomfim/.env e rode install-api-user-service.sh no servidor."
} finally {
  Pop-Location
}