# Lê variáveis SSH do .env do projeto (para deploy e testes).
param([string]$EnvFile = "")

$root = Resolve-Path (Join-Path $PSScriptRoot "..\..")
if (-not $EnvFile) { $EnvFile = Join-Path $root ".env" }
if (-not (Test-Path $EnvFile)) { return @{} }

$out = @{}
foreach ($line in Get-Content $EnvFile) {
  if ($line -match '^\s*#' -or $line -notmatch '=') { continue }
  $k, $v = $line -split '=', 2
  $k = $k.Trim()
  $v = $v.Trim().Trim('"')
  switch -Regex ($k) {
    '^BOMFIM_SSH_TUNNEL$' { $out.Tunnel = $v }
    '^BOMFIM_SSH_KEY$' { $out.KeyPath = $v }
    '^BOMFIM_SSH_USER$' { $out.User = $v }
    '^BOMFIM_SSH_PORT$' { $out.Port = $v }
    '^BOMFIM_SSH_HOST$' { $out.Host = $v }
    '^DB_HOST$' { if (-not $out.Host) { $out.Host = $v } }
  }
}
if ($out.Tunnel -match '^([^@]+)@(.+)$') {
  if (-not $out.User) { $out.User = $Matches[1] }
  if (-not $out.Host) { $out.Host = $Matches[2] }
}
if (-not $out.Port) { $out.Port = "22" }
if (-not $out.KeyPath) {
  $default = Join-Path $env:USERPROFILE ".ssh\site_bomfim_deploy"
  if (Test-Path $default) { $out.KeyPath = $default }
}
return $out