export function digitsOnly(value: string | null | undefined) {
  return (value ?? "").replace(/\D/g, "")
}

export function whatsappHref(phone: string | null | undefined, message?: string) {
  const digits = digitsOnly(phone)
  if (!digits) return null
  const withCountry = digits.length <= 11 ? `55${digits}` : digits
  const text = message ? `?text=${encodeURIComponent(message)}` : ""
  return `https://wa.me/${withCountry}${text}`
}
