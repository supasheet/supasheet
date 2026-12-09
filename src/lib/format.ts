export function formatDate(
  date: Date | string | number | undefined,
  opts: Intl.DateTimeFormatOptions = {}
) {
  if (!date) return ""

  try {
    const options: Intl.DateTimeFormatOptions =
      opts.dateStyle || opts.timeStyle
        ? opts
        : {
            month: opts.month ?? "long",
            day: opts.day ?? "numeric",
            year: opts.year ?? "numeric",
            ...opts,
          }
    return new Intl.DateTimeFormat("en-US", options).format(new Date(date))
  } catch (err) {
    console.error(err)
    return ""
  }
}

export function formatTitle(title: string) {
  // capitalize the first letter of each word and replace underscores with spaces
  return title?.replace(/_/g, " ")?.replace(/\w\S*/g, (txt) => {
    return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
  })
}

/**
 * Text for a database value of unknown shape (a cell, a key, a search param).
 * null and undefined become "", objects and arrays become JSON (instead of
 * "[object Object]"), and everything else uses its normal string form.
 */
export function toText(value: unknown): string {
  if (value == null) return ""
  if (typeof value === "object") return JSON.stringify(value)
  return String(value as string | number | boolean | bigint | symbol)
}
