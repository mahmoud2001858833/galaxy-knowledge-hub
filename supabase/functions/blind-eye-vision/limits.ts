// Per-minute and per-day counters in the memory of one function instance. They stop a runaway page or
// a simple script; they are not exact, because each instance counts on its own. Pure code, tested.

export type LimitHit = "rate_limit" | "daily_limit";

const DAY = 86_400_000;
const AMMAN = 3 * 3_600_000; // UTC+3 all year: the day turns at midnight in Jordan

export class Limits {
  private rows = new Map<string, { minute: number; inMinute: number; day: number; inDay: number }>();

  /** Start a key's day from a count known from elsewhere. */
  seed(key: string, usedToday: number, now: number) {
    const row = this.row(key, now);
    row.inDay = Math.max(row.inDay, usedToday);
  }

  /** Count one use; the limit that was reached, or null when it is allowed. */
  take(key: string, perMinute: number, perDay: number, now: number): LimitHit | null {
    const row = this.row(key, now);
    if (row.inDay >= perDay) return "daily_limit";
    if (row.inMinute >= perMinute) return "rate_limit";
    row.inMinute += 1;
    row.inDay += 1;
    return null;
  }

  private row(key: string, now: number) {
    const minute = Math.floor(now / 60_000);
    const day = Math.floor((now + AMMAN) / DAY);
    let r = this.rows.get(key);
    if (!r) {
      if (this.rows.size > 10_000) this.rows.clear();
      r = { minute, inMinute: 0, day, inDay: 0 };
      this.rows.set(key, r);
    }
    if (r.minute !== minute) { r.minute = minute; r.inMinute = 0; }
    if (r.day !== day) { r.day = day; r.inDay = 0; }
    return r;
  }
}
