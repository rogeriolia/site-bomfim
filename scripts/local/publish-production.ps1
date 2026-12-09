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

$bootstrap = @"
set -e
curl -fsSL https://raw.githubusercontent.com/rogeriolia/site-bomfim/main/scripts/server/bootstrap-from-github.sh -o /tmp/bootstrap.sh
bash /tmp/bootstrap.sh
if [[ -x /opt/site-bomfim/scripts/server/sync-nginx-bomfim-v2.sh ]]; then
  bash /opt/site-bomfim/scripts/server/sync-nginx-bomfim-v2.sh || true
fi
if [[ -x /opt/site-bomfim/scripts/server/sync-nginx.sh ]]; then
  bash /opt/site-bomfim/scripts/server/sync-nginx.sh || true
fi
"@
Write-Host "Publicando em $HostTarget porta $SshPort (main -> /opt/site-bomfim)."
ssh @sshBase $HostTarget $bootstrap