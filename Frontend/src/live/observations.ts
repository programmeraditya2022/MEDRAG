export function readings(field: unknown): string[] {
  const rows = Array.isArray(field) ? field : [field];
  return [
    ...new Set(
      rows
        .map((row) => {
          const v = row?.value;
          if (typeof v === "number" || typeof v === "string")
            return String(v).trim();
          if (typeof v?.raw === "string") return v.raw.trim();
          if (v?.amount != null && typeof v.unit === "string")
            return String(v.amount) + " " + v.unit;
          return "";
        })
        .filter(Boolean),
    ),
  ];
}
export function samePair(result: any, item: number, pack: number) {
  return (
    !!result?.id &&
    result.prescription_item_id === item &&
    result.packaging_scan_id === pack
  );
}
