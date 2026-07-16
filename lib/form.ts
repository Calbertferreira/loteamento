export function formText(formData: FormData, name: string) {
  return String(formData.get(name) ?? "").trim()
}

export function formNullable(formData: FormData, name: string) {
  const value = formText(formData, name)
  return value.length ? value : null
}

export function formNumberString(formData: FormData, name: string, fallback = "0") {
  const value = formText(formData, name)
  if (!value) return fallback

  const normalized = value.includes(",")
    ? value.replace(/\./g, "").replace(",", ".")
    : value

  const parsed = Number.parseFloat(normalized)
  return Number.isFinite(parsed) ? parsed.toFixed(2) : fallback
}

export function formInt(formData: FormData, name: string, fallback = 0) {
  const parsed = Number.parseInt(formText(formData, name), 10)
  return Number.isFinite(parsed) ? parsed : fallback
}

export function formDate(formData: FormData, name: string) {
  const value = formText(formData, name)
  return value.length ? value : null
}

export function formDateTime(formData: FormData, name: string) {
  const value = formText(formData, name)
  return value.length ? new Date(value) : null
}

export function addDays(date: Date, days: number) {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}
