const names = [
  "medicine_name",
  "strength",
  "dosage",
  "dosage_form",
  "route",
  "duration",
  "frequency",
  "timing",
  "release_formulation",
];
function reading(raw: any) {
  if (Array.isArray(raw)) return raw.length === 1 ? readingOne(raw[0]) : "";
  return readingOne(raw);
}
function readingOne(raw: any): string {
  if (
    raw?.evidence?.layout_ambiguous ||
    raw?.layout_ambiguous ||
    raw?.ambiguous ||
    raw?.conflict
  )
    return "";
  const v = raw?.value ?? raw;
  const s =
    typeof v === "string"
      ? v
      : typeof v?.raw === "string"
        ? v.raw
        : (typeof v?.amount === "number" ||
              (typeof v?.amount === "string" &&
                /^\d+(?:\.\d+)?$/.test(v.amount))) &&
            typeof v.unit === "string"
          ? v.amount + " " + v.unit
          : "";
  const value = s.trim();
  return value.length > 180 ||
    /^(unknown|none|null|n\/a|unclear|missing|not specified)$/i.test(value)
    ? ""
    : value;
}
export function usableDetail(value: unknown): string {
  return typeof value === "string" &&
    !/^(missing|unknown|none|null|n\/a|unclear|not specified|not provided|—|-|अज्ञात|उपलब्ध नहीं)$/i.test(
      value.trim(),
    )
    ? value.trim()
    : "";
}
export function checkPair(p: any, row: any) {
  if (p?.verification_id == null) return "unlinked";
  if (
    !row ||
    row.id !== p.verification_id ||
    row.prescription_item_id !== p.item_id ||
    row.patient_id !== p.patient_id ||
    !Number.isSafeInteger(p.patient_id)
  )
    return "unavailable";
  return ["match", "mismatch", "inconclusive"].includes(row.result)
    ? row.result
    : "unavailable";
}
export function draftFields(p: any, captured?: any) {
  const e = p.evidence || {};
  const sources = [
    e.fields,
    e.item?.fields,
    e.prescription_item?.fields,
    e.extracted_fields,
    e.prescription?.fields,
    e.prescription_fields,
    e.extraction?.fields,
    e.item_fields,
    e.extracted?.fields,
    e.source_fields,
    e.prescription_item_fields,
    e.extracted,
    e.item,
    e.prescription_item,
    e,
    captured,
  ].filter(Boolean);
  const result: Record<string, string> = {};
  for (const k of names) {
    if (
      p.state !== "draft" ||
      (p.details &&
        Object.values(p.details).some((v) => typeof v === "string" && v.trim()))
    ) {
      result[k] = usableDetail(p.details?.[k]);
      continue;
    }
    const options = new Set<string>();
    for (const src of sources) {
      if (src[k] != null) options.add(reading(src[k]));
    }
    result[k] = options.size === 1 ? [...options][0] : "";
  }
  return result;
}
export function todayIST(now = Date.now()) {
  return new Date(now + 330 * 60000).toISOString().slice(0, 10);
}
export function lastDay(start: string, days: number) {
  if (!start || !days) return "";
  const d = new Date(start + "T00:00:00Z");
  if (!Number.isFinite(d.getTime())) return "";
  d.setUTCDate(d.getUTCDate() + days - 1);
  return d.toISOString().slice(0, 10);
}
export function prepare(d: any) {
  const clean = (s: any) =>
    String(s ?? "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");
  const counts: Record<string, number> = {
    daily: 1,
    "once daily": 1,
    "once a day": 1,
    "twice daily": 2,
    "twice a day": 2,
    "three times daily": 3,
    "three times a day": 3,
    "four times daily": 4,
    "four times a day": 4,
    "दिन में एक बार": 1,
    "दिन में दो बार": 2,
    "दिन में तीन बार": 3,
  };
  const freq = clean(d.frequency);
  const count = Object.hasOwn(counts, freq)
    ? counts[freq]
    : Number(/^([1-6]) times (?:daily|a day)$/.exec(freq)?.[1] || 0);
  const duration = clean(d.duration).match(
    /^(?:for )?([1-9]\d{0,2}) (days?|weeks?|दिन|सप्ताह)$/,
  );
  const days = duration
    ? +duration[1] * (/^(week|सप्ताह)/.test(duration[2]) ? 7 : 1)
    : 0;
  const dose = clean(d.dosage).match(
    /^([1-9]\d?|100) (tablet|capsule|गोली|कैप्सूल)s?$/,
  );
  const units =
    dose && [dose[2], dose[2] + "s"].includes(clean(d.dosage_form))
      ? dose[1]
      : "";
  const times = clean(d.timing)
    .split(/\s*(?:,|;| and | और )\s*/)
    .map((x) => {
      const m = x.match(/^(\d{1,2}):([0-5]\d)\s*(am|pm)?$/);
      if (!m) return "";
      const n = Number(m[1]);
      if (m[3] ? n < 1 || n > 12 : n > 23) return "";
      return (
        String(m[3] ? (n % 12) + (m[3] === "pm" ? 12 : 0) : n).padStart(
          2,
          "0",
        ) +
        ":" +
        m[2]
      );
    });
  const valid =
    times.every(Boolean) &&
    new Set(times).size === times.length &&
    times.length <= 6;
  return {
    count,
    days,
    units,
    times: valid && (count ? count === times.length : !freq) ? times : [],
  };
}
