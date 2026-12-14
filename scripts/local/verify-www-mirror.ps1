# Compara o bundle servido em www.4lia.com.br com dist/index.html local (pós-build).
param(
  [string]$WwwUrl = "https://www.4lia.com.br/site-bomfim/",
  [string]$DistIndex = ""
)

$ErrorActionPreference = "Stop"
$root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
if (-not $DistIndex) { $DistIndex = Join-Path $root "dist\index.html" }
if (-not (Test-Path $DistIndex)) { throw "Rode npm run build antes. Falta $DistIndex" }

$localJs = [regex]::Match((Get-Content $DistIndex -Raw), 'index-[A-Za-z0-9_-]+\.js').Value
$localHero = (Select-String -Path $DistIndex -Pattern '18-hero-corredor|05-hero-corredores|bomfim:site-build' -AllMatches).Matches.Value | Sort-Object -Unique

$html = curl.exe -fsSL -H "Cache-Control: no-cache" -A "bomfim-www-verify" "$WwwUrl" 2>$null
if ($LASTEXITCODE -ne 0) {
  $html = curl.exe -fsS -H "Cache-Control: no-cache" -A "bomfim-www-verify" "$WwwUrl"
  if ($LASTEXITCODE -ne 0) { throw "Não foi possível buscar $WwwUrl" }
}
if ($html -match 'bomfim-v2\.4lia\.com\.br/site-bomfim' -and $html -notmatch 'index-[A-Za-z0-9_-]+\.js') {
  Write-Host "ok: www redireciona para bomfim-v2 (redirect-only)"
  exit 0
}

$remoteJs = [regex]::Match($html, 'index-[A-Za-z0-9_-]+\.js').Value
Write-Host "www bundle: $remoteJs"
Write-Host "local bundle: $localJs"

if (-not $remoteJs -or $remoteJs -ne $localJs) {
  Write-Host ""
  Write-Host "ERRO: www.4lia.com.br ainda serve build antigo ($remoteJs)." -ForegroundColor Red
  Write-Host "  • Homologação correta: https://bomfim-v2.4lia.com.br/site-bomfim/" -ForegroundColor Yellow
  Write-Host "  • Publique o espelho: configure BOMFIM_WWW_SSH_* no .env e rode npm run deploy:www-4lia" -ForegroundColor Yellow
  Write-Host "  • Ou no Cloudflare: redirect www.4lia.com.br/site-bomfim* -> bomfim-v2.4lia.com.br/site-bomfim (veja docs/backend/www-4lia-espelho.md)" -ForegroundColor Yellow
  exit 1
}

$probe = curl.exe -fsS "https://www.4lia.com.br/site-bomfim/assets/$remoteJs"
if ($probe -match '05-hero-corredores') {
  Write-Host "ERRO: bundle no www ainda referencia 05-hero-corredores (cabines antigas)." -ForegroundColor Red
  exit 1
}
if ($probe -notmatch '18-hero-corredor-cabine-branca') {
  Write-Host "AVISO: bundle no www pode não incluir carrossel 18-hero." -ForegroundColor Yellow
}

Write-Host "ok: www espelha o bundle local ($localJs)"