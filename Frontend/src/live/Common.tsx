import { useUI, translate, Locale, localError, localTime } from "./locale";
import { useEffect, useState, useRef, createContext, useContext } from "react";
import { RefreshCw, ChevronRight } from "lucide-react";
import { api, list, pretty, ist, Problem } from "./api";
export const Settings = createContext({
  lang: "en",
  change: (_l: string) => {},
  user: null as any,
  patient: null as any,
  reload: () => {},
});
export const useSettings = () => useContext(Settings);
export function useLoad(path: string, rev = 0, optional = false) {
  const [loaded, setLoaded] = useState("");
  const [data, setData] = useState<any>(),
    [error, setError] = useState(""),
    [key, setKey] = useState(0);
  useEffect(() => {
    let ok = true;
    setData(undefined);
    setError("");
    if (path)
      api(path)
        .then((v) => {
          if (ok) {
            setLoaded(path);
            setData(v);
          }
        })
        .catch((e) => {
          if (ok) {
            setLoaded(path);
            if (optional && e instanceof Problem && e.status === 404)
              setData(null);
            else setError(e.message);
          }
        });
    return () => {
      ok = false;
    };
  }, [path, key, rev, optional]);
  return {
    data: loaded === path ? data : undefined,
    error: loaded === path ? error : "",
    refresh: () => setKey((k) => k + 1),
    busy: !!path && data === undefined && !error,
  };
}
export function Panel({ title, children, extra }: any) {
  const ui = useUI();
  return (
    <section className="panel">
      {title && (
        <div className="line">
          <h2>{ui(title)}</h2>
          {extra}
        </div>
      )}
      {children}
    </section>
  );
}
export function Message({ q }: any) {
  const language = useContext(Locale);
  const ui = useUI();
  return q.error ? (
    <p role="alert">
      {localError(language, q.error)}{" "}
      <button className="light" onClick={q.refresh}>
        {ui("Retry")}
      </button>
    </p>
  ) : q.busy ? (
    <p role="status">{ui("Loading…")}</p>
  ) : null;
}
export function Data({ value, field = "" }: any) {
  const lang = useContext(Locale);
  const ui = useUI();
  if (value == null || value === "") return <span>—</span>;
  if (typeof value === "boolean") return <>{ui(value ? "Yes" : "No")}</>;
  if (Array.isArray(value))
    return value.length ? (
      <div className="stack">
        {value.map((x, i) => (
          <div key={i}>
            <Data value={x} field={field} />
          </div>
        ))}
      </div>
    ) : (
      <span>{ui("None")}</span>
    );
  if (typeof value !== "object")
    return (
      <>
        {typeof value === "string" &&
        /^\d{4}-\d\d-\d\dT.*(Z|[+-]\d\d:\d\d)$/.test(value)
          ? localTime(lang, value)
          : typeof value === "string" &&
              /^(status|state|action|review_status|result|timezone|type|kind|issues|flags|reason_code|uncertainty_flags|preferred_language|language|environment|release_formulation_status|event_status|notification_type|strength_check|checks|notification_status|approval_status)$/.test(
                field,
              )
            ? ui(value)
            : String(value)}
      </>
    );
  return (
    <dl>
      {Object.entries(value)
        .filter(
          ([k]) =>
            !["access_token", "audio_wav_base64", "password"].includes(k),
        )
        .map(([k, v]) => (
          <div key={k}>
            <dt>{ui(pretty(k))}</dt>
            <dd>
              <Data value={v} field={field === "checks" ? "checks" : k} />
            </dd>
          </div>
        ))}
    </dl>
  );
}
export function Expand({ value, title = "View details" }: any) {
  const ui = useUI();
  return (
    <details>
      <summary>{ui(title)}</summary>
      <Data value={value} />
    </details>
  );
}
export function Field({ label, name, type = "text", options, ...props }: any) {
  const ui = useUI();
  const [filename, setName] = useState("");
  if (type === "file")
    return (
      <label className="translated-file">
        {ui(label || pretty(name))}
        <span>
          {ui("Choose file")} · {filename || ui("No file chosen")}
        </span>
        <input
          type="file"
          name={name}
          required
          {...props}
          onChange={(e) => {
            setName(e.target.files?.[0]?.name || "");
            props.onChange?.(e);
          }}
        />
      </label>
    );
  return (
    <label>
      {ui(label || pretty(name))}
      {options ? (
        <select name={name} required {...props}>
          {options.map((o: any) => (
            <option key={String(o)} value={Array.isArray(o) ? o[0] : o}>
              {ui(Array.isArray(o) ? o[1] : pretty(o))}
            </option>
          ))}
        </select>
      ) : (
        <input
          type={type}
          name={name}
          required
          {...(type === "number" ? { min: 1, step: 1 } : {})}
          {...props}
        />
      )}
    </label>
  );
}
export function Check({ name, children, required = false }: any) {
  const ui = useUI();
  return (
    <label className="check">
      <input type="checkbox" name={name} required={required} />
      {children}
    </label>
  );
}
export function Action({
  children,
  label,
  submit,
  after,
  confirmText,
  kind = "",
  show = true,
  disabled = false,
}: any) {
  const ui = useUI();
  const lang = useContext(Locale);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    ref.current
      ?.querySelectorAll<HTMLInputElement>("input,select,textarea")
      .forEach((el) => el.setCustomValidity(""));
  }, [lang]);
  const [busy, b] = useState(false),
    [err, e] = useState(""),
    [output, o] = useState<any>(),
    lock = useRef(false);
  return (
    <form
      className="stack"
      lang={lang}
      ref={ref}
      onInvalidCapture={(ev) => {
        const el = ev.target as unknown as HTMLInputElement;
        if (!el.validity) return;
        el.setCustomValidity("");
        if (lang === "hi")
          el.setCustomValidity(
            el.validity.valueMissing
              ? "कृपया यह जानकारी भरें।"
              : el.validity.typeMismatch
                ? "सही प्रारूप में जानकारी भरें।"
                : el.validity.rangeUnderflow
                  ? "न्यूनतम मान " + el.min + " है।"
                  : el.validity.rangeOverflow
                    ? "अधिकतम मान " + el.max + " है।"
                    : "कृपया सही जानकारी भरें।",
          );
      }}
      onInputCapture={(ev) =>
        (ev.target as unknown as HTMLInputElement).setCustomValidity?.("")
      }
      onChangeCapture={(ev) =>
        (ev.target as unknown as HTMLInputElement).setCustomValidity?.("")
      }
      onSubmit={async (ev) => {
        ev.preventDefault();
        if (lock.current || disabled) return;
        const form = ev.currentTarget;
        if (confirmText && !window.confirm(ui(confirmText))) return;
        const fields: any = Object.fromEntries(new FormData(form));
        lock.current = true;
        b(true);
        e("");
        o(undefined);
        try {
          const v = await submit(fields, form);
          o(v ?? true);
          after?.(v);
        } catch (x: any) {
          e(x.message || "Operation failed");
        } finally {
          lock.current = false;
          b(false);
        }
      }}
    >
      <fieldset disabled={busy || disabled}>
        {children}
        <button className={kind} type="submit">
          {ui(busy ? "Working…" : label)}
        </button>
      </fieldset>
      {err && <p role="alert">{localError(lang, err)}</p>}
      {show && output !== undefined && (
        <div role="status" className="result">
          {output === true ? ui("Done") : <Data value={output} />}
        </div>
      )}
    </form>
  );
}
export function Records({ title, path, render, rev = 0, paged = true }: any) {
  const ui = useUI();
  const [offset, s] = useState(0);
  const q = useLoad(path + (paged ? "?limit=10&offset=" + offset : ""), rev);
  const rows = list(q.data);
  return (
    <Panel
      title={ui(title)}
      extra={
        <button
          className="icon"
          aria-label={ui("Refresh") + " " + ui(title)}
          onClick={q.refresh}
        >
          <RefreshCw />
        </button>
      }
    >
      <Message q={q} />
      {q.data &&
        !rows.length &&
        (Array.isArray(q.data) ? (
          <p>{ui("No records on this page.")}</p>
        ) : (
          <Data value={q.data} />
        ))}
      {rows.map((x, i) => (
        <div className="record" key={x.id ?? i}>
          {render ? render(x, q.refresh) : <Data value={x} />}
        </div>
      ))}
      {paged && (offset > 0 || rows.length === 10) && (
        <div className="line">
          <button disabled={!offset} onClick={() => s(offset - 10)}>
            {ui("Previous")}
          </button>
          <button disabled={rows.length < 10} onClick={() => s(offset + 10)}>
            {ui("Next")}
          </button>
        </div>
      )}
    </Panel>
  );
}
export function LinkRow({ href, title, note, icon: Icon }: any) {
  const ui = useUI();
  return (
    <a className="linkrow" href={"#" + href}>
      <span className="tile">
        <Icon />
      </span>
      <div>
        <strong>{ui(title)}</strong>
        <small>{ui(note)}</small>
      </div>
      <ChevronRight />
    </a>
  );
}
