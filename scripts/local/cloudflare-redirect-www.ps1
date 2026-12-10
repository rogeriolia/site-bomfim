# Redirect www.4lia.com.br/site-bomfim/* -> bomfim-v2.4lia.com.br (requer token Cloudflare).
param(
  [string]$ZoneName = "4lia.com.br",
  [string]$Token = $env:BOMFIM_CF_API_TOKEN
)

$ErrorActionPreference = "Stop"
if (-not $Token) {
  foreach ($line in Get-Content (Join-Path $PSScriptRoot "..\..\.env") -ErrorAction SilentlyContinue) {
    if ($line -match '^\s*BOMFIM_CF_API_TOKEN=(.+)$') { $Token = $Matches[1].Trim().Trim('"'); break }
  }
}
if (-not $Token) { Write-Host "SKIP: BOMFIM_CF_API_TOKEN ausente (redirect Cloudflare nao aplicado)."; exit 0 }

$headers = @{ Authorization = "Bearer $Token"; "Content-Type" = "application/json" }
$zone = Invoke-RestMethod -Uri "https://api.cloudflare.com/client/v4/zones?name=$ZoneName" -Headers $headers
$zoneId = $zone.result[0].id
if (-not $zoneId) { throw "Zona $ZoneName nao encontrada no Cloudflare." }

$body = @{
  name   = "default"
  kind   = "zone"
  phase  = "http_request_dynamic_redirect"
  rules  = @(
    @{
      expression  = '(http.host eq "www.4lia.com.br" or http.host eq "4lia.com.br") and starts_with(http.request.uri.path, "/site-bomfim")'
      description = "Bomfim site-bomfim -> bomfim-v2"
      action      = "redirect"
      action_parameters = @{
        from_value = @{
          status_code = 302
          target_url  = @{
            expression = 'concat("https://bomfim-v2.4lia.com.br", http.request.uri.path, http.request.uri.query)'
          }
          preserve_query_string = $true
        }
      }
    }
  )
} | ConvertTo-Json -Depth 8

$existing = Invoke-RestMethod -Uri "https://api.cloudflare.com/client/v4/zones/$zoneId/rulesets/phases/http_request_dynamic_redirect/entrypoint" -Headers $headers -ErrorAction SilentlyContinue
if ($existing.success -and $existing.result.id) {
  Invoke-RestMethod -Method PUT -Uri "https://api.cloudflare.com/client/v4/zones/$zoneId/rulesets/$($existing.result.id)" -Headers $headers -Body $body | Out-Null
} else {
  Invoke-RestMethod -Method POST -Uri "https://api.cloudflare.com/client/v4/zones/$zoneId/rulesets" -Headers $headers -Body $body | Out-Null
}
Write-Host "ok: redirect Cloudflare www/4lia /site-bomfim -> bomfim-v2"