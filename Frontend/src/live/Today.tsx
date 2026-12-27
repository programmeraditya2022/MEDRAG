import { useUI, translate, Locale, localError, localTime } from "./locale";
import { useEffect, useState } from "react";
import {
  Check,
  ArrowRight,
  FileScan,
  AudioLines,
  RefreshCw,
  ScanLine,
} from "lucide-react";
import {
  useSettings,
  Message,
  useLoad,
  Expand,
  Action,
  Field,
  LinkRow,
  Panel,
} from "./Common";
import { api, list, pretty } from "./api";

const zone = "Asia/Kolkata";
const dateKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: zone });
function eventTime(e: any) {
  const s = e.scheduled_at ?? e.due_at;
  return typeof s === "string" && /(Z|[+-]\d\d:\d\d)$/.test(s)
    ? new Date(s)
    : null;
}
export const scheduleId = (s: any) =>
  s?.schedule_id ?? s?.id ?? s?.schedule?.id;
export const eventId = (e: any) => e?.event_id ?? e?.id;
export const stockOf = (s: any) =>
  s?.remaining_stock ??
  s?.current_stock ??
  s?.stock_remaining ??
  s?.stock ??
  s?.inventory?.remaining_stock;
export function eventsOf(s: any) {
  const rows = s?.events ?? s?.schedule?.events ?? s?.upcoming_events;
  return Array.isArray(rows) ? rows : [];
}
export function usePoll() {
  const [revision, bump] = useState(0);
  useEffect(() => {
    function update() {
      if (document.visibilityState === "visible") bump((x) => x + 1);
    }
    const timer = setInterval(update, 60000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return revision;
}

export function EventControl({ event, refresh }: any) {
  const ui = useUI();
  const { lang } = useSettings();
  const status = String(event.status || "").toLowerCase(),
    id = eventId(event);
  if (!id || ["taken", "skipped", "cancelled", "canceled"].includes(status))
    return null;
  return (
    <details>
      <summary>
        {lang === "hi"
          ? "खुराक दर्ज करें या समय जाँचें"
          : "Record dose or review timing"}
      </summary>
      <Action
        kind="light"
        label="Review timing"
        submit={() => api("safety/missed-dose/" + id + "?language=" + lang)}
      />
      <Action
        label="Save outcome"
        disabled={!["due", "overdue"].includes(status)}
        submit={(f: any) => {
          if (
            !window.confirm(ui("Record event #" + id + " as " + f.status + "?"))
          )
            throw Error("Cancelled. No change made.");
          return api("reminders/events/" + id + "/record", "POST", {
            status: f.status,
          });
        }}
        after={refresh}
      >
        <Field
          name="status"
          label="What happened?"
          options={[["", "Choose an outcome"], "taken", "skipped", "missed"]}
        />
      </Action>
    </details>
  );
}
export function Today() {
  const ui = useUI();
  const { user, patient, lang } = useSettings(),
    hi = lang === "hi";
  const rev = usePoll();
  const alerts = useLoad(patient ? "reminders/notifications" : "", rev);
  const schedules = useLoad(
    patient ? "reminders/schedules?limit=100" : "",
    rev,
  );
  const [details, save] = useState<any[]>([]),
    [partial, warn] = useState(false),
    [busy, setBusy] = useState(false);
  function refresh() {
    schedules.refresh();
    alerts.refresh();
  }
  useEffect(() => {
    let active = true;
    if (!schedules.data) {
      save([]);
      setBusy(false);
      warn(false);
      return;
    }
    const rows = list(schedules.data);
    async function load() {
      setBusy(true);
      warn(rows.length >= 100);
      const results: any[] = [];
      for (let i = 0; i < rows.length && active; i += 4) {
        const group = await Promise.allSettled(
          rows.slice(i, i + 4).map(async (x) => {
            const id = scheduleId(x);
            if (!id) throw Error("Missing schedule ID");
            const y = Array.isArray(x.events)
              ? x
              : await api("reminders/schedules/" + id);
            return {
              ...x,
              ...y,
              ...y.schedule,
              events: eventsOf(y),
              schedule_id: id,
            };
          }),
        );
        if (!active) return;
        for (const item of group)
          if (item.status === "fulfilled") results.push(item.value);
          else warn(true);
      }
      if (active) {
        save(results);
        setBusy(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [schedules.data]);
  const now = new Date();
  const today = details
    .flatMap((s) =>
      s.events.map((e: any) => ({
        ...e,
        stamp: eventTime(e),
        name:
          e.medicine_name ??
          s.medicine_name ??
          s.details?.medicine_name ??
          s.profile?.medicine_name ??
          "Schedule #" + s.schedule_id,
      })),
    )
    .filter(
      (e) =>
        e.stamp &&
        Number.isFinite(+e.stamp) &&
        dateKey(e.stamp) === dateKey(now),
    )
    .sort((a, b) => +a.stamp - +b.stamp);
  const count = today.filter((x) => x.status === "taken").length;
  const low = details.filter(
    (s) =>
      s.low_stock === true ||
      s.refill_due === true ||
      (typeof stockOf(s) === "number" &&
        typeof s.refill_threshold === "number" &&
        stockOf(s) <= s.refill_threshold),
  );
  return (
    <div className="mr-journal">
      <div className="mr-heading">
        <div>
          <div className="mr-kicker">
            {now.toLocaleDateString(hi ? "hi-IN" : "en-IN", {
              timeZone: zone,
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </div>
          <h1>
            {hi ? "नमस्ते" : "Hello"},{" "}
            {(patient?.full_name || user.full_name).split(" ")[0]}.
          </h1>
        </div>
        <a href={patient ? "#prescription" : "#patient"} className="mr-quiet">
          <FileScan />
          {patient
            ? hi
              ? "पर्चा स्कैन करें"
              : "Scan prescription"
            : ui("Create patient profile")}
        </a>
      </div>
      <div className="mr-columns">
        <section className="mr-day">
          <div className="mr-split">
            <h2>{hi ? "आज की दवाएँ" : "Today’s medicines"}</h2>
            {patient && (
              <button
                className="icon"
                aria-label={ui("Refresh schedule")}
                onClick={refresh}
              >
                <RefreshCw />
              </button>
            )}
          </div>
          {!patient ? (
            <>
              <p>
                {ui(
                  "Create a patient profile to set up reminders. If you are a caregiver, you can request access directly.",
                )}
              </p>
              <LinkRow
                href="family"
                title="Caregiver access"
                note="Request or review sharing"
                icon={ArrowRight}
              />
            </>
          ) : (
            <>
              <Message q={schedules} />
              {partial && (
                <p role="alert">
                  {ui(
                    "Only part of your schedule could be loaded. Check the reminders page.",
                  )}
                </p>
              )}
              {busy && !schedules.busy && (
                <p role="status">{ui("Reading events…")}</p>
              )}
              {!busy &&
                !schedules.busy &&
                !schedules.error &&
                !partial &&
                !today.length && (
                  <p className="empty">
                    {hi
                      ? "आज का कोई समय नहीं मिला। रिमाइंडर देखें।"
                      : "No timed events to display for today. Check your schedules under Reminders."}
                  </p>
                )}
              {today.length > 0 && (
                <div className="mr-progress">
                  <div>
                    {today.map((e, i) => (
                      <i
                        key={i}
                        className={e.status === "taken" ? "filled" : ""}
                      />
                    ))}
                  </div>
                  {count} / {today.length} {hi ? "ली गईं" : "taken"}
                </div>
              )}
              {today.map((e, i) => (
                <article
                  className={
                    "mr-event " + (e.status === "pending" ? "next" : "")
                  }
                  key={eventId(e) ?? i}
                >
                  <time>
                    {e.stamp.toLocaleTimeString(hi ? "hi-IN" : "en-US", {
                      hour12: !hi,
                      timeZone: zone,
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </time>
                  <span
                    className={
                      "mr-pin " + (e.status === "taken" ? "recorded" : "")
                    }
                  >
                    {e.status === "taken" && <Check />}
                  </span>
                  <div>
                    <div className="mr-split">
                      <h3>
                        {/^Schedule #\d+$/.test(e.name) ? ui(e.name) : e.name}
                      </h3>
                      <small>{ui(pretty(e.status || "unrecorded"))}</small>
                    </div>
                    <EventControl event={e} refresh={refresh} />
                  </div>
                </article>
              ))}
              <a href="#reminders">
                {ui("Manage reminders")} <ArrowRight />
              </a>
            </>
          )}
        </section>
        <div className="mr-rail">
          <a className="mr-ask" href="#assistant">
            <AudioLines />
            <h2>{hi ? "सवाल पूछें" : "Ask Medrag"}</h2>
            <p>
              {hi
                ? "हिंदी या अंग्रेज़ी में बोलें या लिखें।"
                : "Speak or type in English or Hindi."}
            </p>
            <span>
              {ui("Open assistant")} <ArrowRight />
            </span>
          </a>
          {patient && (
            <section>
              <div className="mr-split">
                <h3>{ui("Refills")}</h3>
                <a href="#refills">{ui("View stock →")}</a>
              </div>
              {low.length ? (
                low.map((s) => (
                  <p key={s.schedule_id}>
                    {s.medicine_name || ui("Schedule #") + s.schedule_id} ·{" "}
                    {stockOf(s) ?? ui("Check stock")} {ui("remaining")}
                  </p>
                ))
              ) : (
                <p>{ui("Review supply and log refills.")}</p>
              )}
            </section>
          )}
          <a className="mr-quiet" href="#prescription">
            <ScanLine />
            {ui("Check a medicine label")}
          </a>
        </div>
      </div>
      {patient && (
        <Panel
          title={hi ? "सूचनाएँ" : "Notifications"}
          extra={<a href="#reminders">{ui("All reminders →")}</a>}
        >
          <Message q={alerts} />
          {alerts.data &&
            (list(alerts.data).length ? (
              list(alerts.data).map((x, i) => (
                <Expand
                  key={i}
                  title={String(
                    ui(x.message ?? x.title ?? pretty(x.type ?? "reminder")),
                  )}
                  value={x}
                />
              ))
            ) : Array.isArray(alerts.data) ? (
              <p>{ui("No notifications.")}</p>
            ) : (
              <Expand title="Notification summary" value={alerts.data} />
            ))}
        </Panel>
      )}
    </div>
  );
}
