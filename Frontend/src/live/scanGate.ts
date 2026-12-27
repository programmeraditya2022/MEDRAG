// Shared across the two upload forms and in-app navigation in this tab.
type Scan = { name: string; start: number };
let active: Scan | null = null;
const listeners = new Set<() => void>();
export const currentScan = () => active;
export function watchScans(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function update(next: Scan | null) {
  active = next;
  listeners.forEach(listener => listener());
}
export async function scanOnce<T>(name: string, send: () => Promise<T>) {
  if (active) throw Error("Wait for the current scan to finish.");
  update({ name, start: Date.now() });
  try {
    return await send();
  } finally {
    update(null);
  }
}
