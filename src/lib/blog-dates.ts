const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "28 Jun 2026" -> "2026-06-28" */
export function parseDisplayDate(display: string): string {
  const [day, month, year] = display.trim().split(/\s+/);
  const index = MONTHS.indexOf(month);
  if (index < 0) throw new Error(`Unrecognised month in date: ${display}`);
  return `${year}-${String(index + 1).padStart(2, "0")}-${day.padStart(2, "0")}`;
}

/** "2026-06-28" -> "28 Jun 2026" */
export function formatDisplayDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  return `${Number(day)} ${MONTHS[Number(month) - 1]} ${year}`;
}
