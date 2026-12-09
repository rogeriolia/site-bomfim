# Configura secrets SSH do GitHub Actions (uma vez). Requer: gh auth login
param(
  [string]$KeyPath = "$env:USERPROFILE\.ssh\site_bomfim_deploy",
  [string]$SshHost = "",
  [string]$SshUser = "root",
  [string]$Repo = "rogeriolia/site-bomfim"
)

$ErrorActionPreference = "Stop"
$root = Resolve-Path (Join-Path $PSScriptRoot "..\..")

if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
  Write-Error "Instale GitHub CLI: https://cli.github.com/ e rode: gh auth login"
}

gh auth status *> $null
if ($LASTEXITCODE -ne 0) {
  Write-Host "Nao autenticado no GitHub. Complete o login no navegador..."
  gh auth login -h github.com -p https -w
  if ($LASTEXITCODE -ne 0) { Write-Error "gh auth login falhou" }
}

if (-not $SshHost) {
  $envFile = Join-Path $root ".env"
  if (Test-Path $envFile) {
    foreach ($line in Get-Content $envFile) {
      if ($line -match '^\s*BOMFIM_SSH_TUNNEL=(.+)$') {
        $target = $Matches[1].Trim().Trim('"')
        if ($target -match '@(.+)$') { $SshHost = $Matches[1] }
        if ($target -match '^([^@]+)@') { $SshUser = $Matches[1] }
        break
      }
    }
  }
}
if (-not $SshHost) { $SshHost = "177.153.59.252" }

if (-not (Test-Path $KeyPath)) {
  Write-Error "Chave nao encontrada: $KeyPath"
}

$keyContent = Get-Content -Raw -Path $KeyPath

Write-Host "Repo: $Repo"
Write-Host "SSH_HOST=$SshHost SSH_USER=$SshUser (chave: $KeyPath)"
gh secret set SSH_HOST -b $SshHost -R $Repo
gh secret set SSH_USER -b $SshUser -R $Repo
gh secret set SSH_PRIVATE_KEY -b $keyContent -R $Repo
Write-Host ""
Write-Host "OK. Secrets gravados. Teste: gh workflow run deploy.yml -R $Repo"
Write-Host "Ou Actions -> Deploy site + API -> Run workflow"