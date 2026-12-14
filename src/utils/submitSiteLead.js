/**
 * POST único para formulários de conversão (evita divergência entre páginas).
 */
export async function submitSiteLead(payload) {
  const response = await fetch(`${import.meta.env.BASE_URL}api/leads.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    credentials: 'same-origin',
  })
  const result = await response.json()
  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Não foi possível enviar. Tente novamente.')
  }
  return result
}