# Instala site_bomfim_deploy.pub no root@KingHost (primeira vez, senha SSH do painel).
param(
  [string]$KeyPubPath = "$env:USERPROFILE\.ssh\site_bomfim_deploy.pub",
  [string]$HostTarget = "root@177.153.59.252"
)

if (-not (Test-Path $KeyPubPath)) {
  Write-Error "Gere a chave ou copie para: $KeyPubPath"
  exit 1
}
$line = (Get-Content -Raw $KeyPubPath).Trim()
Write-Host "Adicionando chave em $HostTarget (vai pedir senha SSH da KingHost)..."
$cmd = "mkdir -p ~/.ssh && chmod 700 ~/.ssh && grep -qF '${($line.Split()[1].Substring(0,20))}' ~/.ssh/authorized_keys 2>/dev/null || echo '$line' >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys && echo DEPLOY_KEY_OK"
ssh -o PreferredAuthentications=password -o PubkeyAuthentication=no $HostTarget $cmd
if ($LASTEXITCODE -eq 0) {
  Write-Host "OK. Teste: ssh -i $env:USERPROFILE\.ssh\site_bomfim_deploy $HostTarget echo ok"
  Write-Host "Depois: scripts\local\setup-github-deploy-secrets.ps1"
}