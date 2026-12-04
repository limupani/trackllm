// Display formats from docs/UI_SPEC.md "General".

const DASH = "—";
const COST_DECIMALS = 6;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const tokenFormat = new Intl.NumberFormat("en-US");

const isMissing = (value) => value === null || value === undefined;

/**
 * US dollars, up to 6 decimals with trailing zeros removed: 0.000123 → "$0.000123".
 * 0 → "$0"; a positive cost below $0.0000005 → "< $0.000001"; null → "—".
 * @param {number | null | undefined} usd
 * @returns {string}
 */
export function formatCost(usd) {
  if (isMissing(usd)) return DASH;
  const fixed = usd.toFixed(COST_DECIMALS);
  if (usd > 0 && Number(fixed) === 0) return "< $0.000001";
  return `$${fixed.replace(/\.?0+$/, "")}`;
}

/**
 * "820 ms" below one second, "1.24 s" from 1,000 ms. null → "—".
 * @param {number | null | undefined} ms
 * @returns {string}
 */
export function formatLatency(ms) {
  if (isMissing(ms)) return DASH;
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

/**
 * "5 Dec 2026, 14:32:05" in the browser's local time, or in `timeZone` if given.
 * null or an invalid date → "—".
 * @param {string | Date | null | undefined} value ISO 8601 timestamp or Date
 * @param {string} [timeZone] IANA zone such as "UTC"; default is the browser's zone
 * @returns {string}
 */
export function formatDateTime(value, timeZone) {
  if (isMissing(value)) return DASH;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return DASH;

  // Assemble from parts so the month name does not depend on the locale data ("Sep" vs "Sept").
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map(({ type, value: part }) => [type, part]),
  );
  const month = MONTHS[Number(parts.month) - 1];
  return `${Number(parts.day)} ${month} ${parts.year}, ${parts.hour}:${parts.minute}:${parts.second}`;
}

/**
 * Token count with thousands separators: 12345 → "12,345". 0 → "0", null → "—".
 * @param {number | null | undefined} count
 * @returns {string}
 */
export function formatTokens(count) {
  if (isMissing(count)) return DASH;
  return tokenFormat.format(count);
}

/**
 * Cut text to `max` characters and add "…" when it was longer. null → "—".
 * @param {string | null | undefined} text
 * @param {number} [max=120]
 * @returns {string}
 */
export function truncate(text, max = 120) {
  if (isMissing(text)) return DASH;
  return text.length > max ? `${text.slice(0, max)}…` : text;
}
