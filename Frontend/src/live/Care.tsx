import { prepare, lastDay } from "./prepare";
import { PlanInputs } from "./PlanInputs";
import { eligible, schedulePayload, accessibleName } from "./workflow";
import { useUI, translate, Locale, localError, localTime } from "./locale";
import { EventControl, eventsOf, stockOf } from "./Today";
import { useState, useRef, useEffect } from "react";
import {
  Panel,
  Action,
  Field,
  Check,
  Data,
  Expand,
  Records,
  useSettings,
  useLoad,
  Message,
} from "./Common";
import { api, pretty, list } from "./api";
const rem = "reminders/";
export function Planner({ stock = false }) {
  const ui = useUI();
  const [rev, bump] = useState(0),
    [id, select] = useState(""),
    [pid, version] = location.hash.split("/").slice(1);
  const refresh = () => bump((x) => x + 1),
    { lang } = useSettings();
  const q = useLoad(id ? rem + "schedules/" + id : "", rev);
  const req = useRef<{ key: string; uuid: string } | null>(null);
  const [event, setEvent] = useState("");
  const [created, markCreated] = useState(false);
  const profile = useLoad(
    !stock && /^[1-9]\d*$/.test(pid || "") ? "profiles/" + pid : "",
  );
  const allowed = eligible(profile.data, pid, version);
  const planStart = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (allowed) planStart.current?.focus();
  }, [allowed, pid, version]);
  const t = (en: string, hi: string) => (lang === "hi" ? hi : en);

  return (
    <div className="stack">
      <div className="grid2">
        <Records
          rev={rev}
          path={rem + "schedules"}
          title={stock ? "Supply records" : "Schedules"}
          render={(x: any) => {
            const row = x.schedule || x,
              key = row.id ?? row.schedule_id;
            return (
              <>
                <strong>
                  {row.medicine_name || ui("Schedule #") + key} ·{" "}
                  {ui(row.status || row.state)}
                </strong>
                <p>
                  {ui("Stock:")}{" "}
                  <Data value={stockOf(row) ?? ui("See details")} />
                </p>
                <Expand value={row} />
                {key && (
                  <button
                    className="light"
                    onClick={() => {
                      select(String(key));
                      requestAnimationFrame(() =>
                        document.getElementById("pickedSchedule")?.focus(),
                      );
                      refresh();
                    }}
                  >
                    {ui("Manage #")}
                    {key}
                  </button>
                )}
              </>
            );
          }}
        />
        <Panel title={stock ? "Add a refill" : "Schedule details"}>
          <div
            id="pickedSchedule"
            tabIndex={-1}
            style={{ scrollMarginTop: 120 }}
          >
            {!id && (
              <p>
                {t(
                  "Choose a schedule in the list to see its reminders and stock.",
                  "रिमाइंडर और स्टॉक देखने के लिए सूची से समय-सारणी चुनें।",
                )}
              </p>
            )}
          </div>
          <Message q={q} />
          {id && q.data && (
            <div key={id} className="stack">
              <strong>
                {q.data.medicine_name || q.data.schedule?.medicine_name || ""}{" "}
                {ui("Schedule #")}
                {id}
              </strong>
              <div>
                {ui("Remaining stock")}{" "}
                <Data value={stockOf(q.data.schedule ?? q.data)} />
              </div>
              <Expand value={q.data} title="Full schedule and history" />
              {!stock &&
                eventsOf(q.data).map((event: any, i: number) => (
                  <div key={event.id ?? i}>
                    <strong>
                      {event.scheduled_at || event.due_at
                        ? localTime(lang, event.scheduled_at || event.due_at)
                        : ui("Time")}{" "}
                      · {ui(pretty(event.status || "unrecorded"))}
                    </strong>
                    <Expand value={event} />
                    <EventControl event={event} refresh={refresh} />
                  </div>
                ))}
              {stock ? (
                <Action
                  label="Record refill"
                  confirmText={"Add stock to schedule #" + id + "?"}
                  submit={async (f: any) => {
                    const key = id + ":" + f.quantity;
                    if (req.current?.key !== key)
                      req.current = { key, uuid: crypto.randomUUID() };
                    const response = await api(
                      rem + "schedules/" + id + "/refill",
                      "POST",
                      { quantity: +f.quantity, request_id: req.current.uuid },
                    );
                    req.current = null;
                    return response;
                  }}
                  after={refresh}
                >
                  <Field type="number" name="quantity" max={100000} />
                </Action>
              ) : (
                <Action
                  label="Stop schedule"
                  kind="danger"
                  confirmText={
                    "Stop future reminders for schedule #" + id + "?"
                  }
                  submit={() => api(rem + "schedules/" + id + "/stop", "POST")}
                  after={refresh}
                />
              )}
            </div>
          )}
        </Panel>
      </div>
      <Records
        title="Notifications"
        path={rem + "notifications"}
        paged={false}
        rev={rev}
      />
      {!stock && (
        <div className="grid2">
          <Panel title="New schedule · Asia/Kolkata">
            <Message q={profile} />
            {created ? (
              <p role="status">
                {t(
                  "Reminder schedule saved. Check your schedule list.",
                  "समय-सारणी सहेजी गई। सूची में जाँचें।",
                )}
              </p>
            ) : !allowed ? (
              <div className="stack">
                <p>
                  {t(
                    "Open a confirmed medicine in Medicines and choose Create a reminder. A draft or an older version cannot be used.",
                    "दवाइयों में पुष्टि की हुई दवा खोलें और रिमाइंडर बनाएँ चुनें। मसौदे या पुराने संस्करण का उपयोग नहीं कर सकते।",
                  )}
                </p>
                <a href="#medications">
                  {t("Choose a medicine →", "दवा चुनें →")}
                </a>
              </div>
            ) : (
              <>
                <div
                  className="result"
                  ref={planStart}
                  tabIndex={-1}
                  style={{ scrollMarginTop: 120 }}
                >
                  <strong>{accessibleName(profile.data)}</strong>
                  <Data value={profile.data.details} />
                </div>
                <p>
                  {ui(
                    "Use the latest confirmed profile version. Enter only reviewed instructions.",
                  )}
                </p>
                <Action
                  label="Create schedule"
                  show={false}
                  after={() => {
                    markCreated(true);
                    refresh();
                  }}
                  submit={async (f: any) => {
                    const payload = schedulePayload(
                      profile.data,
                      pid,
                      version,
                      f,
                      Number(f.times),
                    );
                    const verified = prepare(profile.data.details);
                    if (
                      (verified.days &&
                        lastDay(payload.start_date, verified.days) !==
                          payload.end_date) ||
                      (verified.count && verified.count !== Number(f.times)) ||
                      (verified.units && verified.units !== f.units_per_dose) ||
                      (verified.times.length &&
                        verified.times.slice().sort().join() !==
                          payload.reminder_times.join())
                    )
                      throw Error(
                        t(
                          "Check the schedule against the confirmed medicine.",
                          "पुष्टि की हुई दवा से समय और मात्रा मिलाएँ।",
                        ),
                      );
                    const preview = [
                      accessibleName(profile.data),
                      payload.start_date + " — " + payload.end_date,
                      payload.reminder_times.join(", ") + " IST",
                      ui("Units per dose") + " " + payload.units_per_dose,
                      ui("Initial stock") + " " + payload.initial_stock,
                      ui("Refill threshold") + " " + payload.refill_threshold,
                      ui("Notify approved caregiver") +
                        " " +
                        ui(payload.notify_caregiver ? "Yes" : "No"),
                      ui("Create these reminders?"),
                    ].join("\n");
                    if (!window.confirm(preview))
                      throw Error("Cancelled. No change made.");
                    return api(rem + "schedules", "POST", payload);
                  }}
                >
                  <PlanInputs
                    key={pid + ":" + version}
                    details={profile.data.details}
                  />
                  <Check name="notify_caregiver">
                    {ui("Notify approved caregiver")}
                  </Check>
                  <Check name="reviewed" required>
                    {ui("I reviewed this schedule.")}
                  </Check>
                </Action>
              </>
            )}
          </Panel>
          <div className="stack">
            <Panel title="Record an event">
              <p>
                {t(
                  "Choose a schedule above, then select the time you want to review. You can also record today's doses from Overview.",
                  "ऊपर समय-सारणी चुनें और फिर खुराक का समय चुनें। आज की खुराक होम से भी दर्ज कर सकते हैं।",
                )}
              </p>
              <a href="#dashboard">
                {t("See today’s medicines →", "आज की दवाएँ देखें →")}
              </a>
            </Panel>
            <details>
              <summary>
                {t(
                  "Advanced · look up an event by ID",
                  "विस्तृत विकल्प · खुराक क्रमांक से खोजें",
                )}
              </summary>
              <Panel title="Record an event">
                <p>
                  {ui(
                    "Find the event ID under schedule details. Lack of acknowledgement alone does not mean a missed dose.",
                  )}
                </p>
                <Action
                  label="Save event"
                  after={refresh}
                  confirmText="Confirm this event status?"
                  submit={(f: any) =>
                    api(rem + "events/" + f.event_id + "/record", "POST", {
                      status: f.status,
                    })
                  }
                >
                  <Field
                    name="event_id"
                    type="number"
                    value={event}
                    onChange={(e: any) => setEvent(e.target.value)}
                  />
                  <Field
                    name="status"
                    options={[
                      ["", "Choose an outcome"],
                      "taken",
                      "skipped",
                      "missed",
                    ]}
                  />
                </Action>
              </Panel>
              <Panel title="Missed-dose review">
                <Action
                  label="View timing"
                  submit={(f: any) =>
                    api(
                      "safety/missed-dose/" + f.event_id + "?language=" + lang,
                    )
                  }
                >
                  <Field name="event_id" type="number" />
                </Action>
              </Panel>
            </details>
          </div>
        </div>
      )}
    </div>
  );
}
export function Family() {
  const ui = useUI();
  const { user, patient, lang } = useSettings(),
    [rev, b] = useState(0);
  const refresh = () => b((x) => x + 1);
  return (
    <div className="stack">
      <Panel title="Request caregiver access">
        <p>
          {lang === "hi"
            ? "देखभालकर्ता के रूप में जुड़ने के लिए मरीज़ से उनका क्रमांक लें। अनुमति मिलने पर केवल साझा की गई जानकारी दिखेगी।"
            : "To help someone, ask them for their patient number. They must approve access and choose what to share."}
        </p>
        {patient && (
          <strong>
            {lang === "hi" ? "आपका मरीज़ क्रमांक" : "Your patient number"} ·{" "}
            {patient.id}
          </strong>
        )}
        <Action
          label="Send access request"
          after={refresh}
          confirmText="Request access to this patient’s shared records?"
          submit={(f: any) =>
            api("caregivers/request", "POST", {
              patient_id: +f.patient_id,
              relationship: f.relationship,
            })
          }
        >
          <div className="grid2">
            <Field type="number" name="patient_id" />
            <Field name="relationship" minLength={2} maxLength={50} />
          </div>
        </Action>
      </Panel>
      <Records
        rev={rev}
        title="Access requests"
        path="caregivers/"
        paged={false}
        render={(x: any) => (
          <>
            <Data value={x} />
            {user.id === x.caregiver_id ? (
              x.status === "approved" && (
                <>
                  <Action
                    label="Shared profiles"
                    submit={() =>
                      api("shared-profiles/" + x.patient_id + "?limit=100")
                    }
                  />
                  <Action
                    label="Patient notifications"
                    submit={() =>
                      api(rem + "caregiver/" + x.patient_id + "/notifications")
                    }
                  />
                </>
              )
            ) : (
              <div className="line">
                {(x.status === "pending"
                  ? ["approve"]
                  : x.status === "approved"
                    ? ["revoke"]
                    : []
                ).map((k) => (
                  <Action
                    key={k}
                    label={pretty(k)}
                    kind={k === "revoke" ? "danger" : ""}
                    confirmText={
                      pretty(k) + " caregiver #" + x.caregiver_id + "?"
                    }
                    after={refresh}
                    submit={() => api("caregivers/" + x.id + "/" + k, "PATCH")}
                  />
                ))}
              </div>
            )}
          </>
        )}
      />
    </div>
  );
}
function PmbiLookup() {
  const hi = useSettings().lang === "hi";
  const [data, setData] = useState<any>();

  return (
    <Panel title={hi ? "PMBI ?????? ????" : "PMBI reference catalogue"}>
      <p>
        {hi
          ? "????????? ????? ???? ??? ?? ????"
          : "Unverified entries for research only. These cannot confirm a prescription."}
      </p>

      <Action
        label={hi ? "?????" : "Search PMBI"}
        show={false}
        submit={(f: any) => {
          setData(undefined);
          return api(
            "medicines/reference/pmbi?q=" +
            encodeURIComponent(f.term.trim())
          );
        }}
        after={setData}
      >
        <Field
          name="term"
          label={hi
            ? "????????? ??? ?? PMBI ???"
            : "English name or PMBI code"}
        />
      </Action>

      {data && (
        <p role="status">
          {data.items.length} / {data.matches}
          {" "}
          {hi ? "??????" : "matches"}
        </p>
      )}

      {data?.items.map((r: any) => (
        <div className="record" key={r.code}>
          <strong>{r.description}</strong>
          <p>
            PMBI #{r.code} ? {r.unit} ?
            {" "}
            {hi ? "?????" : "Page"} {r.page}
          </p>
        </div>
      ))}
    </Panel>
  );
}

export function Catalogue() {
  const ui = useUI();
  const [rows, set] = useState<any[]>();
  return (
    <div className="stack">
      <PmbiLookup />
      <Panel title="Find a medicine">
        <Action
          label="Search"
          show={false}
          submit={(f: any) => {
            set(undefined);
            return api(
              "medicines/search?q=" +
                encodeURIComponent(f.query) +
                "&include_unverified=" +
                !!f.unverified,
            );
          }}
          after={set}
        >
          <Field name="query" label="Medicine name" minLength={2} />
          <Check name="unverified">
            {ui("Include unverified demonstration records")}
          </Check>
        </Action>
        {rows && !rows.length && <p>{ui("No matches found.")}</p>}
        {rows?.map(({ medicine: m }) => (
          <div className="record" key={m.id}>
            <h3>
              {m.brand_name} · {ui(m.is_verified ? "Verified" : "Unverified")}
            </h3>
            <Action
              kind="light"
              label="Composition and source"
              submit={() => api("medicines/" + m.id)}
            />
          </div>
        ))}
      </Panel>
    </div>
  );
}
export function Tools() {
  const ui = useUI();
  const { lang } = useSettings();
  return (
    <div className="stack">

      <section className="panel">
        <h2>
          {lang === "hi"
            ? "PMBI दवा सूची का मूल्यांकन"
            : "PMBI catalogue evaluation"}
        </h2>

        <p>
          {lang === "hi"
            ? "शोध के लिए प्रारंभिक परिणाम"
            : "Preliminary research results"}
        </p>

        <div className="stack">
          {[
            ["Staged products","अस्थायी सूची के उत्पाद","529"],
            ["Eligible products","पात्र उत्पाद","528"],
            ["Generic names","जेनेरिक नाम","304"],
            ["Ingredient matches","घटक मिलान","7/12 (58.33%)"],
            ["Exact component matches","सटीक घटक मिलान","6/12 (50%)"],
            ["Precision hold","दशमलव सटीकता की समीक्षा","1"]
          ].map(([en,hi,value]) => (
            <div className="line" key={en}>
              <span>{lang === "hi" ? hi : en}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>

        <p>
          {lang === "hi"
            ? "डेमो डेटा पर आधारित परिणाम। चिकित्सा उपयोग के लिए सत्यापित नहीं।"
            : "Based on demo comparisons. Products remain unverified for clinical use."}
        </p>
      </section>

<Panel title="Local services">
        <div className="grid2">
          {[
            "/",
            "health",
            "db-health",
            "knowledge/status",
            "knowledge/sources",
            "retrieval/status",
            "llm/status",
          ].map((p) => (
            <Action
              key={p}
              label={p === "/" ? "API root" : pretty(p)}
              kind="light"
              submit={() => api(p)}
            />
          ))}
        </div>
      </Panel>
      <div className="grid2">
        {["knowledge", "retrieval"].map((k) => (
          <Panel
            title={k === "retrieval" ? "Semantic search" : "Keyword search"}
            key={k}
          >
            <Action
              label="Search evidence"
              submit={(f: any) =>
                api(k + "/search", "POST", { query: f.query, language: lang })
              }
            >
              <Field name="query" minLength={3} />
            </Action>
          </Panel>
        ))}
        <Panel title="Read a passage">
          <Action
            label="View source"
            submit={(f: any) => api("knowledge/chunks/" + f.id)}
          >
            <Field name="id" type="number" label="Chunk ID" />
          </Action>
        </Panel>
        <Panel title="Local model check">
          <Action
            label="Run diagnostic"
            submit={(f: any) =>
              api("llm/diagnostic", "POST", { language: lang, task: f.task })
            }
          >
            <Field
              name="task"
              options={["greeting", "translation", "instruction_following"]}
            />
          </Action>
        </Panel>
      </div>
    </div>
  );
}
