export function eligible(p: any, expectedId: string, expectedVersion: string) {
  return (
    !!p &&
    p.state === "confirmed" &&
    p.scheduling_allowed === true &&
    Number.isSafeInteger(p.id) &&
    p.id > 0 &&
    String(p.id) === expectedId &&
    Number.isSafeInteger(p.version) &&
    p.version > 0 &&
    String(p.version) === expectedVersion &&
    typeof p.details?.medicine_name === "string" &&
    !!p.details.medicine_name.trim()
  );
}
export function schedulePayload(
  p: any,
  expectedId: string,
  expectedVersion: string,
  f: Record<string, string>,
  count: number,
) {
  if (!eligible(p, expectedId, expectedVersion) || !f.reviewed)
    throw Error("Review the current medicine profile first.");
  if (!Number.isInteger(count) || count < 1 || count > 6)
    throw Error("Check the reminder count.");
  const times = Array.from({ length: count }, (_, i) => f["time" + i]).sort();
  if (
    times.some((t) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(t)) ||
    new Set(times).size !== times.length
  )
    throw Error("Use a different time for each reminder.");
  if (!f.start_date || !f.end_date || f.end_date < f.start_date)
    throw Error("Check the start and end dates.");
  for (const key of ["units_per_dose", "initial_stock", "refill_threshold"]) {
    const value = Number(f[key]),
      dose = key === "units_per_dose";
    if (
      !f[key]?.trim() ||
      !Number.isInteger(value) ||
      value < (dose ? 1 : 0) ||
      value > (dose ? 100 : 100000)
    )
      throw Error("Check the quantities.");
  }
  return {
    profile_id: p.id,
    profile_version: p.version,
    timezone: "Asia/Kolkata",
    reminder_times: times,
    start_date: f.start_date,
    end_date: f.end_date,
    units_per_dose: +f.units_per_dose,
    initial_stock: +f.initial_stock,
    refill_threshold: +f.refill_threshold,
    reviewed: true,
    notify_caregiver: !!f.notify_caregiver,
  };
}
export function safeSource(value: unknown) {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password)
      return url.href;
  } catch {}
  return undefined;
}
export function canDraft(result: any) {
  return result === "match" || result === "inconclusive";
}
export function accessibleName(p: any) {
  const text = [p?.details?.medicine_name, p?.details?.strength]
    .filter((x) => typeof x === "string" && x.trim())
    .join(" · ");
  return text;
}
