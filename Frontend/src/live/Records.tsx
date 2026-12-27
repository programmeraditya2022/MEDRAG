import { recoverItem } from "./history";
import { sourceFields, rememberItem, session } from "./api";
import { draftFields, checkPair, usableDetail } from "./prepare";
import { accessibleName, canDraft, eligible } from "./workflow";
import { useUI, translate, Locale, localError, localTime } from "./locale";
import { readings } from "./observations";
import { currentScan, scanOnce, watchScans } from "./scanGate";
import { useContext, useEffect, useState, useSyncExternalStore } from "react";
import { api, ist, pretty } from "./api";
import {
  Panel,
  Field,
  Action,
  Records,
  Expand,
  Data,
  Check,
  Message,
  useLoad,
} from "./Common";
function ScanProgress() {
  const ui = useUI();
  const job = useSyncExternalStore(watchScans, currentScan);
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    if (!job) return;
    const timer = window.setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [job]);
  if (!job) return null;
  const elapsed = Math.max(0, Math.floor((now - job.start) / 1000));
  return (
    <div className="result">
      <strong>
        {ui(job.name)} {ui("· waiting for server ·")} {elapsed}
        {ui("s")}
      </strong>
      <p role="status">
        {ui(
          elapsed < 30
            ? "One scan at a time. Keep this tab open."
            : "Still waiting. Check the Vite and FastAPI terminals. Check history before retrying.",
        )}
      </p>
    </div>
  );
}
function Upload({ pack, after }: any) {
  const ui = useUI();
  const active = useSyncExternalStore(watchScans, currentScan);
  const [receipt, setReceipt] = useState("");
  return (
    <Panel title={pack ? "2 · Packaging" : "1 · Prescription"}>
      <Action
        label={pack ? "Scan packaging" : "Read prescription"}
        show={false}
        disabled={!!active}
        submit={(_: any, form: HTMLFormElement) => {
          const body = new FormData(form);
          const label = pack ? "Packaging" : "Prescription";
          setReceipt("");
          return scanOnce(label, async () => {
            const start = performance.now();
            const result = await api(
              pack ? "packaging/upload" : "prescriptions/upload",
              "POST",
              body,
            );
            if (!result?.id)
              throw Error("Missing scan ID. Check history before retrying.");
            setReceipt(
              label +
                " #" +
                result.id +
                " saved in " +
                ((performance.now() - start) / 1000).toFixed(1) +
                "s",
            );
            form.reset();
            return result;
          });
        }}
        after={after}
      >
        <Field
          name="file"
          type="file"
          accept="image/jpeg,image/png"
          label="Demo image · JPG or PNG"
        />
        {pack && (
          <Field
            name="packaging_type"
            options={["unknown", "strip", "box", "bottle"]}
          />
        )}
      </Action>
      {receipt && <p role="status">{ui(receipt)}</p>}
    </Panel>
  );
}
function Original({ kind, id }: any) {
  const ui = useUI();
  const path = "originals/" + kind + "/" + id;
  return (
    <details>
      <summary>{ui("Original image")}</summary>
      <div className="line">
        <Action
          label="Download original"
          kind="light"
          submit={async () => {
            const file = await api(path, "GET", undefined, true);
            const link = document.createElement("a");
            link.href = URL.createObjectURL(file);
            link.download =
              kind + "-" + id + (file.type === "image/png" ? ".png" : ".jpg");
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 60000);
          }}
        />
        <Action
          label="Delete original"
          kind="danger"
          confirmText={
            "Permanently delete the original image for " +
            kind +
            " #" +
            id +
            "?"
          }
          submit={() => api(path + "?confirm=delete-original", "DELETE")}
        />
      </div>
    </details>
  );
}
function Run({ run, pick, selected }: any) {
  const ui = useUI();
  useEffect(() => {
    document.getElementById("active-extraction")?.focus();
  }, [run]);
  const value = (x: any) => readings(x).join(" / ") || null;
  return (
    <div id="active-extraction" tabIndex={-1} style={{ scrollMarginTop: 110 }}>
      <Panel title={"Extraction #" + run.id}>
        <p role="status">
          {ui("Run #")}
          {run.id} {ui("opened ·")} {run.items?.length ?? 0} {ui("item(s)")}
        </p>
        {run.items?.length ? (
          run.items.map((x: any) => (
            <div className="record" key={x.id}>
              <strong>
                {ui("Item #")}
                {x.id} · {ui(pretty(x.status))}
              </strong>
              <h3>
                <Data value={value(x.fields?.medicine_name)} />
              </h3>
              <Data
                value={Object.fromEntries(
                  Object.entries(x.fields ?? {}).map(([name, field]) => [
                    name,
                    value(field),
                  ]),
                )}
              />
              <button type="button" onClick={() => pick(x.id)}>
                {ui(
                  String(x.id) === selected ? "Selected item #" : "Use item #",
                )}
                {x.id}
              </button>
              <Expand title="Issues and source evidence" value={x} />
            </div>
          ))
        ) : (
          <p>{ui("No items extracted. Review the source.")}</p>
        )}
        <Expand title="Unassigned rows" value={run.unassigned_rows} />
      </Panel>
    </div>
  );
}
export function Scan() {
  const lang = useContext(Locale);
  const ui = useUI();
  const [rx, setRx] = useState<any>(),
    [pack, setPack] = useState<any>(),
    [run, setRun] = useState<any>(),
    [choice, select] = useState(""),
    [scan, choose] = useState(""),
    [match, setMatch] = useState<any>(),
    [rev, bump] = useState(0);
  function pick(id: any) {
    select(String(id));
    setMatch(null);
  }
  function prescription(x: any) {
    setRx(x);
    setRun(null);
    pick("");
    bump((n) => n + 1);
  }
  function packaging(x: any) {
    setPack(x);
    choose(String(x.id));
    setMatch(null);
    bump((n) => n + 1);
  }
  const wrongItem =
    !!run &&
    !!choice &&
    !run.items?.some((item: any) => String(item.id) === choice);
  const valid =
    !wrongItem &&
    match &&
    String(match.prescription_item_id) === choice &&
    String(match.packaging_scan_id) === scan;
  return (
    <div className="stack">
      <ScanProgress />
      <div className="grid2">
        <Upload after={prescription} />
        <Upload pack after={packaging} />
      </div>
      {rx && (
        <Panel title={"Prescription #" + rx.id}>
          <p className="ocr">{rx.ocr_text}</p>
          <Expand value={rx} title="OCR evidence" />
          <Original kind="rx" id={rx.id} />
          <Action
            key={rx.id}
            label="Extract medicines"
            show={false}
            submit={() => api("prescriptions/" + rx.id + "/extract", "POST")}
            after={(x: any) => {
              x.items?.forEach(rememberItem);
              setRun(x);
              pick("");
              bump((n) => n + 1);
            }}
          />
          <Records
            title="Previous extractions"
            rev={rev}
            path={"prescriptions/" + rx.id + "/extractions"}
            render={(x: any) => (
              <Action
                show={false}
                label={
                  (run?.id === x.id ? "View active run #" : "Open run #") + x.id
                }
                kind="light"
                submit={() =>
                  api("prescriptions/" + rx.id + "/extractions/" + x.id)
                }
                after={(y: any) => {
                  y.items?.forEach(rememberItem);
                  setRun(y);
                  pick("");
                }}
              />
            )}
          />
        </Panel>
      )}
      {run && (
        <Run
          run={run}
          selected={choice}
          pick={(id: number) => {
            pick(id);
            requestAnimationFrame(() =>
              document
                .querySelector<HTMLInputElement>('input[name="item"]')
                ?.focus(),
            );
          }}
        />
      )}
      {pack && (
        <Panel title={"Packaging #" + pack.id}>
          <p className="ocr">{pack.ocr_text}</p>
          <Expand
            title="Packaging observations and OCR coordinates"
            value={pack.extracted_information}
          />
          <Expand value={pack} />
          <Original kind="pack" id={pack.id} />
        </Panel>
      )}

      <Panel title="3 · Compare and review">
        <p>
          {lang === "hi"
            ? run
              ? "जाँच क्र. " + run.id + " में दवा चुनें। "
              : "सहेजी हुई दवा चुनें या पिछली जाँच खोलें। "
            : run
              ? "Use the item button in extraction #" + run.id + ". "
              : "Select a saved item or open an extraction. "}
          {ui("Every comparison needs human review.")}
        </p>
        <Action
          label="Compare"
          disabled={wrongItem}
          show={false}
          submit={() =>
            api("verifications/", "POST", {
              prescription_item_id: +choice,
              packaging_scan_id: +scan,
            })
          }
          after={(x: any) => {
            setMatch(x);
            bump((n) => n + 1);
          }}
        >
          <div className="grid2">
            <Field
              name="item"
              readOnly={!!run}
              style={{ scrollMarginTop: 150 }}
              label="Prescription item ID"
              type="number"
              value={choice}
              onChange={(e: any) => pick(e.target.value)}
            />
            <Field
              name="scan"
              label="Packaging scan ID"
              type="number"
              value={scan}
              onChange={(e: any) => {
                choose(e.target.value);
                setMatch(null);
              }}
            />
          </div>
        </Action>
        {valid && (
          <div className="result">
            <h3>
              {ui(pretty(match.result))} {ui("· Needs review")}
            </h3>
            <Data value={match.comparison} />
            <Data value={match.issues} />
            <Expand value={match} />
          </div>
        )}
        {choice &&
          !wrongItem &&
          (!scan || (valid && canDraft(match?.result))) && (
            <Action
              key={choice + "-" + match?.id}
              label={"Create draft for item #" + choice}
              submit={() =>
                api("profiles/", "POST", {
                  item_id: +choice,
                  verification_id: valid ? match.id : null,
                })
              }
              confirmText={
                valid
                  ? "Attach this comparison and create a draft?"
                  : "Create a draft without packaging verification?"
              }
            />
          )}
        <a href="#medications">{ui("Review saved drafts →")}</a>
      </Panel>
      <div className="grid2">
        {["prescriptions", "packaging"].map((path, i) => (
          <Records
            key={path}
            rev={rev}
            title={pretty(path) + " history"}
            path={path + "/"}
            render={(x: any) => (
              <>
                <strong>
                  #{x.id} · {x.original_filename}
                </strong>
                <small>{localTime(lang, x.created_at)}</small>
                <Action
                  kind="light"
                  label={"Open #" + x.id}
                  show={false}
                  submit={() => api(path + "/" + x.id)}
                  after={(v: any) => {
                    (i ? packaging : prescription)(v);
                    window.scrollTo(0, 0);
                  }}
                />
              </>
            )}
          />
        ))}
      </div>
      <Records
        rev={rev}
        title="Comparison history"
        path="verifications/"
        render={(x: any) => (
          <Action
            label={"#" + x.id + " · " + pretty(x.result) + " · Review"}
            kind="light"
            show={false}
            submit={() => api("verifications/" + x.id)}
            after={(y: any) => {
              select(String(y.prescription_item_id));
              choose(String(y.packaging_scan_id));
              setMatch(y);
              window.scrollTo(0, 0);
            }}
          />
        )}
      />
    </div>
  );
}
const fields = [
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
function Editor({ id, refresh }: any) {
  const ui = useUI();
  const lang = useContext(Locale);
  const [saved, announce] = useState(false);
  const q = useLoad("profiles/" + id),
    p = q.data,
    [action, set] = useState("correct");
  const t = (en: string, hi: string) => (lang === "hi" ? hi : en);
  const [lookup, finish] = useState<{ profile: any; failed: boolean } | null>(
    null,
  );
  const proposed = p ? draftFields(p, sourceFields(p.item_id)) : {};
  const complete = (values: any) =>
    fields.slice(0, 6).every((k) => !!usableDetail(values?.[k]));
  const reviewed = complete(p?.details);
  const pair = useLoad(
    p?.state === "draft" && Number.isSafeInteger(p.verification_id)
      ? "verifications/" + p.verification_id
      : "",
  );
  const result = checkPair(p, pair.data);
  const blocked =
    p?.state === "draft" && !["match", "unlinked"].includes(result);
  const warning = pair.busy
    ? t("Checking the linked comparison…", "मिलान जाँच रहे हैं…")
    : result === "inconclusive"
      ? t(
          "Packaging comparison is inconclusive. Review the evidence before scheduling. Saving edits does not change the comparison.",
          "पैकेट का मिलान अनिर्णायक है। रिमाइंडर से पहले प्रमाण जाँचें। विवरण बदलने से मिलान नहीं बदलता।",
        )
      : result === "mismatch"
        ? t(
            "The packaging does not match. Check the original prescription and package.",
            "पैकेट मेल नहीं खाता। पर्चा और पैकेट जाँचें।",
          )
        : t(
            "Could not verify this item's comparison. Reopen the profile or retry.",
            "मिलान की पुष्टि नहीं हुई। प्रोफ़ाइल फिर खोलें।",
          );

  const pending =
    p?.state === "draft" &&
    !reviewed &&
    !sourceFields(p.item_id) &&
    !complete(proposed) &&
    lookup?.profile !== p;
  useEffect(() => {
    if (!pending) return;
    let keep = true;
    const epoch = session();
    const active = () => keep && epoch === session();
    recoverItem(p, api, active)
      .then((item) => {
        if (!active()) return;
        if (item) rememberItem(item);
        finish({ profile: p, failed: !item });
      })
      .catch(() => {
        if (active()) finish({ profile: p, failed: true });
      });
    return () => {
      keep = false;
    };
  }, [pending, p]);
  const setup = () => {
    const form = document.querySelector<HTMLFormElement>(
      "#medicineEditor form",
    );
    const edited =
      action === "correct" &&
      fields.some((k) => {
        const el = form?.elements.namedItem(k) as HTMLInputElement | null;
        return el && el.value !== el.defaultValue;
      });
    const target = reviewed && !edited ? "confirm" : "correct";
    if (action !== target) set(target);
    requestAnimationFrame(() => {
      const form = document.querySelector<HTMLFormElement>(
        "#medicineEditor form",
      );
      if (!form) return;
      const missing = Array.from(
        form.querySelectorAll<HTMLInputElement>("input[required]"),
      ).find((el) => !el.validity.valid);
      const next =
        missing || form.querySelector<HTMLButtonElement>("button[type=submit]");
      next?.focus();
      next?.scrollIntoView({ block: "center" });
    });
  };
  return (
    <div className="stack">
      <Message q={q} />
      {p && (
        <>
          <Panel title={"Profile #" + p.id + " · " + pretty(p.state)}>
            {saved && (
              <p role="status">
                {lang === "hi" ? "बदलाव सहेजा गया।" : "Change saved."}
              </p>
            )}
            {accessibleName(p) && <h3>{accessibleName(p)}</h3>}
            {p.state === "draft" && (
              <div className="stack">
                {blocked && (
                  <>
                    <p role="alert">{warning}</p>
                    {result === "unavailable" && !pair.busy && (
                      <button type="button" onClick={pair.refresh}>
                        {ui("Retry")}
                      </button>
                    )}
                    {["inconclusive", "mismatch"].includes(result) && (
                      <Expand title="View details" value={pair.data.issues} />
                    )}
                    <a className="btn" href="#prescription">
                      {t("Review in Scan & verify", "स्कैन और मिलान देखें")}
                    </a>
                  </>
                )}
                <button
                  type="button"
                  disabled={pending || blocked}
                  onClick={setup}
                >
                  {t("Set up a reminder", "रिमाइंडर सेट करें")}
                </button>
                <p role="status">
                  {blocked
                    ? t(
                        "Reminder paused. Check the comparison above.",
                        "रिमाइंडर शुरू नहीं हुआ। ऊपर मिलान देखें।",
                      )
                    : pending
                      ? t(
                          "Looking up the original prescription…",
                          "मूल पर्चा खोज रहे हैं…",
                        )
                      : reviewed
                        ? t(
                            "Confirm the saved details before scheduling. Save any edits first.",
                            "पहले बदलाव सहेजें और दवा की पुष्टि करें।",
                          )
                        : t(
                            "Check the suggestions against the prescription, save corrections and confirm. The reminder is not active yet.",
                            "पर्चे से जानकारी मिलाएँ, सुधार सहेजें और पुष्टि करें। अभी रिमाइंडर चालू नहीं है।",
                          )}
                </p>
                {!pending && !reviewed && !complete(proposed) && (
                  <p>
                    {t(
                      "Check missing information in the original",
                      "मूल पर्चे में यह जानकारी जाँचें",
                    )}{" "}
                    ·{" "}
                    {fields
                      .slice(0, 6)
                      .filter((k) => !proposed[k])
                      .map((k) => ui(pretty(k)))
                      .join(", ")}
                  </p>
                )}
                {lookup?.profile === p && lookup?.failed && (
                  <p role="alert">
                    {t(
                      "Could not retrieve the exact saved item. Check Source evidence or open the original extraction in Scan & verify. Do not guess.",
                      "मूल दवा की जानकारी नहीं मिली। स्रोत या पुरानी जाँच देखें। अनुमान न लगाएँ।",
                    )}
                  </p>
                )}
              </div>
            )}
            <Data value={p.details} />
            {eligible(p, String(id), String(p.version)) && (
              <a className="btn" href={"#reminders/" + id + "/" + p.version}>
                {ui("Create a reminder →")}
              </a>
            )}
            {p.state === "confirmed" &&
              !eligible(p, String(id), String(p.version)) && (
                <p>
                  {lang === "hi"
                    ? "इस प्रोफ़ाइल पर रिमाइंडर की अनुमति अभी नहीं है।"
                    : "Scheduling is not available for this profile."}
                </p>
              )}
            <Expand title="Source evidence" value={p.evidence} />
            <p>
              {ui("Version")} {p.version} ·{" "}
              {ui(p.shared ? "Shared" : "Private")} {ui("· Item #")}
              {p.item_id}
            </p>
            <Field
              name="action"
              value={action}
              onChange={(e: any) => {
                set(e.target.value);
                announce(false);
              }}
              options={[
                "correct",
                "confirm",
                "reject",
                "discontinue",
                "share",
                "unshare",
              ]}
            />
            {action === "share" && (
              <p>
                {ui("Approved caregivers will be able to see this profile.")}
              </p>
            )}
            {pending ? null : action === "confirm" && blocked ? (
              <p>{warning}</p>
            ) : action === "confirm" && !reviewed ? (
              <p>{ui("Correct and review the missing details first.")}</p>
            ) : (
              <Action
                key={p.id + ":" + action + p.version}
                label={pretty(action) + " profile"}
                confirmText={pretty(action) + " profile #" + id + "?"}
                submit={(f: any) => {
                  const details = Object.fromEntries(
                    fields.map((k) => [k, usableDetail(f[k]) || null]),
                  );
                  if (action === "correct" && !complete(details))
                    throw Error(
                      t(
                        "Missing is not a valid value. Check the original prescription.",
                        "अधूरी जानकारी के लिए मूल पर्चा देखें।",
                      ),
                    );
                  return api("profiles/" + id + "/actions", "POST", {
                    version: p.version,
                    action,
                    reason: f.reason,
                    reviewed: !!f.reviewed,
                    ...(action === "correct" ? { details } : {}),
                  });
                }}
                after={() => {
                  announce(true);
                  set(
                    action === "correct" && p.state === "draft" && !blocked
                      ? "confirm"
                      : "correct",
                  );
                  q.refresh();
                  refresh();
                }}
              >
                {action === "correct" && (
                  <div className="grid2">
                    {fields.map((k, i) => (
                      <Field
                        key={k}
                        name={k}
                        defaultValue={proposed[k] ?? ""}
                        required={i < 6}
                        maxLength={180}
                      />
                    ))}
                  </div>
                )}
                <Field
                  name="reason"
                  minLength={3}
                  maxLength={500}
                  defaultValue={
                    ["correct", "confirm"].includes(action)
                      ? lang === "hi"
                        ? "दवा विवरण की समीक्षा"
                        : "Medication details review"
                      : ""
                  }
                />
                {["confirm", "correct"].includes(action) && (
                  <Check name="reviewed" required>
                    {ui("I checked all fields against the prescription.")}
                  </Check>
                )}
              </Action>
            )}
          </Panel>
          <Records
            path={"profiles/" + id + "/history"}
            title="Revision history"
            rev={p.version}
            render={(x: any) => (
              <Expand title={"v" + x.version + " · " + x.action} value={x} />
            )}
          />
        </>
      )}
    </div>
  );
}
function ProfileChoice({ row, selected, choose }: any) {
  const ui = useUI();
  const current = useLoad("profiles/" + row.id, row.version);
  const title =
    accessibleName(current.data) ||
    (current.data?.state === "draft"
      ? draftFields(current.data, sourceFields(current.data.item_id))
          .medicine_name
      : "");
  const lang = useContext(Locale);
  return (
    <button className="light" aria-pressed={selected} onClick={choose}>
      <span>
        {title || (lang === "hi" ? "दवा" : "Medicine") + " #" + row.id}
        <small style={{ display: "block" }}>
          #{row.id} · {ui(pretty(row.state))} ·{" "}
          {ui(row.shared ? "Shared" : "Private")}
        </small>
      </span>
    </button>
  );
}
export function Profiles() {
  const ui = useUI();
  const [id, s] = useState<number | undefined>(
      () => Number(location.hash.split("/")[1]) || undefined,
    ),
    [rev, b] = useState(0);
  return (
    <div className="grid2">
      <Records
        title="Medication profiles"
        path="profiles/"
        rev={rev}
        render={(x: any) => (
          <ProfileChoice
            row={x}
            selected={id === x.id}
            choose={() => {
              s(x.id);
              requestAnimationFrame(() =>
                document.getElementById("medicineEditor")?.focus(),
              );
            }}
          />
        )}
      />
      {id ? (
        <div id="medicineEditor" tabIndex={-1} style={{ scrollMarginTop: 120 }}>
          <Editor key={id} id={id} refresh={() => b((n) => n + 1)} />
        </div>
      ) : (
        <Panel title="Review your medicines">
          <p>
            {ui(
              "Select a profile to see medicine details, make corrections or manage sharing.",
            )}
          </p>
          <a href="#prescription">{ui("Scan a prescription →")}</a>
        </Panel>
      )}
    </div>
  );
}
