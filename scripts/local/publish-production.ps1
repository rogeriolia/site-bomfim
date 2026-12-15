# Publica a main do GitHub no servidor de produção (KingHost /opt/site-bomfim).
# Não usa GitHub Actions. Use BOMFIM_SSH_KEY + BOMFIM_SSH_TUNNEL (ou USER/HOST) no .env.
param(
  [string]$KeyPath = "",
  [string]$HostTarget = "",
  [string]$SshPort = ""
)

$root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
$sshEnv = & (Join-Path $PSScriptRoot "read-ssh-env.ps1")
if (-not $HostTarget -and $sshEnv.User -and $sshEnv.Host) {
  $HostTarget = "$($sshEnv.User)@$($sshEnv.Host)"
}
if (-not $HostTarget) { $HostTarget = "root@177.153.59.252" }
if (-not $KeyPath) { $KeyPath = $sshEnv.KeyPath }
if (-not $KeyPath) { $KeyPath = "$env:USERPROFILE\.ssh\site_bomfim_deploy" }
if (-not $SshPort) { $SshPort = $sshEnv.Port }
if (-not $SshPort) { $SshPort = "22" }
if (-not (Test-Path $KeyPath)) {
  Write-Error "Chave não encontrada: $KeyPath — defina BOMFIM_SSH_KEY no .env (chave privada KingHost)."
  exit 1
}
$sshBase = @("-i", $KeyPath, "-o", "BatchMode=yes", "-p", $SshPort)
# raw.githubusercontent.com não resolve SHA completo (40 chars) — use curto ou main.
$gitSha = (git -C $root rev-parse --short=12 HEAD 2>$null).Trim()
if (-not $gitSha) { $gitSha = "main" }

$bootstrap = @"
set -e
curl -fsSL https://raw.githubusercontent.com/rogeriolia/site-bomfim/$gitSha/scripts/server/bootstrap-from-github.sh -o /tmp/bootstrap.sh
bash /tmp/bootstrap.sh
ROOT="/opt/site-bomfim"
[[ -d "`$HOME/site-bomfim/dist" ]] && ROOT="`$HOME/site-bomfim"
if [[ -x "`$ROOT/scripts/server/sync-nginx-bomfim-v2.sh" ]]; then
  bash "`$ROOT/scripts/server/sync-nginx-bomfim-v2.sh" || true
fi
if [[ -x "`$ROOT/scripts/server/sync-nginx.sh" ]]; then
  bash "`$ROOT/scripts/server/sync-nginx.sh" || true
fi
"@
Write-Host "Publicando em $HostTarget porta $SshPort (main -> /opt/site-bomfim ou ~/site-bomfim)."
ssh @sshBase $HostTarget $bootstrap