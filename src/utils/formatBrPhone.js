const TOLL_FREE_PREFIX = '0800'

function is0800Path(digits) {
  if (!digits) return false
  return TOLL_FREE_PREFIX.startsWith(digits) || digits.startsWith(TOLL_FREE_PREFIX)
}

function format0800(digits) {
  const d = digits.slice(0, 11)
  if (d.length <= 4) return d
  const rest = d.slice(4)
  if (rest.length <= 3) return `${TOLL_FREE_PREFIX} ${rest}`
  return `${TOLL_FREE_PREFIX} ${rest.slice(0, 3)} ${rest.slice(3)}`
}

function formatStandard(digits) {
  const d = digits.slice(0, 11)
  if (d.length < 3) return d ? `(${d}` : ''
  const area = `(${d.slice(0, 2)}) `
  const rest = d.slice(2)
  return `${area}${rest.length > 4 ? `${rest.slice(0, rest.length > 8 ? 5 : 4)}-${rest.slice(rest.length > 8 ? 5 : 4)}` : rest}`
}

export function formatBrPhone(value) {
  const digits = String(value ?? '').replace(/\D/g, '').slice(0, 11)
  if (is0800Path(digits)) return format0800(digits)
  return formatStandard(digits)
}