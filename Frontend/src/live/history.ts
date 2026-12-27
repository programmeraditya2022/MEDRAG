// Match the exact item, even if several extractions exist for a single image.
type Read = (path: string) => Promise<any>;
export async function recoverItem(
  profile: any,
  read: Read,
  active: () => boolean,
) {
  const id = profile.item_id;
  const valid = (x: any) => Number.isSafeInteger(x) && x > 0;
  if (!valid(id) || profile.state !== "draft") return null;
  let requests = 0;
  const get = async (path: string) => {
    if (!active() || ++requests > 120) throw Error("History lookup stopped");
    const value = await read(path);
    if (!active()) throw Error("Session changed");
    return value;
  };
  async function* pages(path: string) {
    for (let offset = 0; ; offset += 100) {
      const rows = await get(path + "?limit=100&offset=" + offset);
      if (!Array.isArray(rows)) throw Error("Unexpected history");
      yield* rows;
      if (rows.length < 100) return;
    }
  }
  for await (const rx of pages("prescriptions/")) {
    if (!valid(rx?.id)) continue;
    const path = "prescriptions/" + rx.id + "/extractions";
    for await (const row of pages(path)) {
      if (!valid(row?.id) || row.prescription_id !== rx.id) continue;
      const run = await get(path + "/" + row.id);
      if (
        run?.id !== row.id ||
        run.prescription_id !== rx.id ||
        !Array.isArray(run.items)
      )
        continue;
      const matches = run.items.filter(
        (it: any) => it?.id === id && it.extraction_run_id === run.id,
      );
      if (matches.length === 1 && matches[0].fields) return matches[0];
    }
  }
  return null;
}
