export function getUserTimezone(): string {
  const offset = new Date().getTimezoneOffset()
  const absOffset = Math.abs(offset)
  const hours = Math.floor(absOffset / 60)
  const minutes = absOffset % 60
  const sign = offset <= 0 ? "+" : "-"
  return `${sign}${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`
}

export function convertTimeToUserTimezone(value: string | null): string {
  if (!value) return ""

  const normalizedValue = value.replace(/([+-])(\d{2})$/, "$1$2:00")
  const today = new Date().toISOString().split("T")[0]
  const isoString = `${today}T${normalizedValue}`

  try {
    const date = new Date(isoString)
    if (isNaN(date.getTime())) {
      return value.replace(/[+-]\d{2}(:\d{2})?$/, "")
    }

    return date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    })
  } catch {
    return value.replace(/[+-]\d{2}(:\d{2})?$/, "")
  }
}

export function getTimeWithTimezone(timeValue: string): string | null {
  if (!timeValue) return null
  return `${timeValue}${getUserTimezone()}`
}
