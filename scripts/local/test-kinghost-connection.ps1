# Testa TCP + autenticação SSH na KingHost usando o .env do projeto.
$ErrorActionPreference = "Continue"
Write-Host "`n=== Variáveis lidas do .env ===" -ForegroundColor Cyan
$e = & (Join-Path $PSScriptRoot "read-ssh-env.ps1")
$e.GetEnumerator() | ForEach-Object { Write-Host "  $($_.Key) = $($_.Value)" }
if (-not $e.KeyPath) {
  Write-Host "`nAVISO: BOMFIM_SSH_KEY nao definido. Salve a chave da KingHost e aponte no .env." -ForegroundColor Yellow
}
Write-Host "`n=== Teste de conexao (portas, usuario, chave/senha) ===" -ForegroundColor Cyan
python (Join-Path $PSScriptRoot "probe-kinghost-ssh.py")
exit $LASTEXITCODE