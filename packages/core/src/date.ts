/** Format an ISO-8601 datetime string for display (UI / logs). */
export function formatIsoDateTime(
  iso: string,
  locale: string = "en-US",
): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}
