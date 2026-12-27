// Authentication stays in the current tab's memory. A reload ends the session.
let token = "";
let epoch = 0;
const extracted = new Map<number, any>();
export function rememberItem(item: any) {
  if (Number.isSafeInteger(item?.id) && item.fields)
    extracted.set(item.id, item.fields);
}
export function sourceFields(id: number) {
  return extracted.get(id);
}
const uploads = new Map<string, number>();
export async function reusePhoto(
  path: string,
  file: File,
  send: () => Promise<any>,
  confirmReuse: () => boolean,
) {
  const stamp = session();
  if (!crypto.subtle || file.size > 10485760) return send();
  const hash = Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", await file.arrayBuffer()),
    ),
  ).join("-");
  if (stamp !== session()) throw Error("Session changed");
  const key = path + "/" + hash;
  const id = uploads.get(key);
  if (id && confirmReuse()) {
    const existing = await api(path + "/" + id);
    if (existing?.id !== id) throw Error("Check saved photos before retrying.");
    return existing;
  }
  const result = await send();
  if (stamp === session() && Number.isSafeInteger(result?.id))
    uploads.set(key, result.id);
  return result;
}
export const session = () => epoch;
export function setToken(value: string) {
  epoch++;
  extracted.clear();
  uploads.clear();
  token = value;
}
export class Problem extends Error {
  status: number;
  constructor(status: number, msg: string) {
    super(msg);
    this.status = status;
  }
}
export async function api(
  path: string,
  method = "GET",
  payload?: unknown,
  blob = false,
) {
  const auth = token,
    stamp = epoch;
  const headers = new Headers();
  if (auth) headers.set("Authorization", "Bearer " + auth);
  let body: BodyInit | undefined;
  if (payload instanceof FormData || payload instanceof URLSearchParams)
    body = payload;
  else if (payload !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(payload);
  }
  const url = path === "/" ? "/backend-root" : "/api/v1/" + path;
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body,
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
      signal: AbortSignal.timeout(295000),
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      throw new Problem(
        0,
        "No response after 295 seconds. The server may still finish. Check history before retrying.",
      );
    }
    throw new Problem(
      0,
      "Connection interrupted. Check the backend and refresh your records before retrying.",
    );
  }
  if (stamp !== epoch) throw new Problem(0, "Session changed");
  if (response.status === 401 && auth)
    window.dispatchEvent(new Event("medrag-expired"));
  if (blob && response.ok) return response.blob();
  const raw = await response.text();
  if (stamp !== epoch) throw new Problem(0, "Session changed");
  let result: any = null;
  if (raw) {
    try {
      result = JSON.parse(raw);
    } catch {
      throw new Problem(
        response.status,
        "Unexpected response. Check FastAPI on port 8025.",
      );
    }
  }
  if (!response.ok) {
    const d = result?.detail;
    const msg = Array.isArray(d)
      ? d
          .map((x: any) => [x.loc?.slice(1).join(" "), x.msg].join(" "))
          .join(". ")
      : typeof d === "string"
        ? d
        : "Request failed";
    throw new Problem(response.status, msg + " (" + response.status + ")");
  }
  return result;
}
export const list = (v: any): any[] =>
  Array.isArray(v)
    ? v
    : ([
        "items",
        "results",
        "schedules",
        "notifications",
        "profiles",
        "events",
        "data",
      ]
        .map((k) => v?.[k])
        .find(Array.isArray) ?? []);
export const pretty = (s: string) =>
  s.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase());
export const ist = (s: string) =>
  new Date(s).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
