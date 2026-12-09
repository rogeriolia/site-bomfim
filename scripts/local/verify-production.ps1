# Confere deploy no KingHost e DNS publico (rode na pasta do repo).
param(
  [string]$KeyPath = "$env:USERPROFILE\.ssh\site_bomfim_deploy",
  [string]$HostTarget = "root@177.153.59.252",
  [string]$ExpectedIp = "177.153.59.252",
  [string]$PublicHost = "bomfim-v2.4lia.com.br"
)

$ErrorActionPreference = "Continue"
Write-Host "`n=== 1) DNS publico ($PublicHost) ===" -ForegroundColor Cyan
$dns = nslookup $PublicHost 8.8.8.8 2>&1 | Out-String
if ($dns -match [regex]::Escape($ExpectedIp)) {
  Write-Host "OK: DNS inclui o IP do servidor ($ExpectedIp)" -ForegroundColor Green
} elseif ($dns -match "104\.21\.|172\.67\.") {
  Write-Host "AVISO: DNS via Cloudflare (proxy). Confira registro A -> $ExpectedIp (DNS only para certbot)." -ForegroundColor Yellow
  Write-Host $dns.Trim()
} elseif ($dns -match "Non-existent|nao encontrou|NXDOMAIN") {
  Write-Host "FALHA: subdomain $PublicHost NAO EXISTE no DNS." -ForegroundColor Red
  Write-Host "      Crie registro A: $PublicHost -> $ExpectedIp"
} else {
  Write-Host $dns.Trim()
}

Write-Host "`n=== 2) Servidor KingHost (SSH) ===" -ForegroundColor Cyan
if (-not (Test-Path $KeyPath)) {
  Write-Host "Chave SSH nao encontrada: $KeyPath" -ForegroundColor Red
  exit 1
}
ssh -i $KeyPath -o BatchMode=yes -o ConnectTimeout=10 $HostTarget `
  "stat -c 'index.html %y' /opt/site-bomfim/dist/index.html 2>/dev/null || echo NO_DIST; systemctl is-active bomfim-site-api 2>/dev/null || echo NO_API; curl -sS -m 3 http://127.0.0.1:5183/api/admin/session.php 2>/dev/null || echo API_DOWN" 2>&1

Write-Host "`n=== 3) GitHub Actions ===" -ForegroundColor Cyan
Write-Host "Secrets SSH: scripts\local\setup-github-deploy-secrets.ps1 (apos gh auth login)"
Write-Host "Chave publica no servidor: type $KeyPath.pub"
Write-Host "Deploy manual: npm run deploy`n"