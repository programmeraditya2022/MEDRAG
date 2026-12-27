import { rememberItem, reusePhoto } from "./api";
import { canDraft } from "./workflow";
import { localError, localTime } from "./locale";
import { useState, useEffect, useRef, useSyncExternalStore } from "react";
import {
  FileImage,
  PackageOpen,
  ArrowLeft,
  Check,
  TriangleAlert,
  ChevronRight,
} from "lucide-react";
import { api, ist, list, session } from "./api";
import { Panel, useSettings, useLoad, Message, Expand } from "./Common";
import { currentScan, watchScans, scanOnce } from "./scanGate";
import { readings, samePair } from "./observations";
import { Scan } from "./Records";
import "./guide.css";

function Saved({ pack, select, disabled, t }: any) {
  const { lang } = useSettings();
  const [offset, set] = useState(0);
  const q = useLoad(
    (pack ? "packaging" : "prescriptions") + "/?limit=10&offset=" + offset,
  );
  const rows = list(q.data);
  return (
    <div className="stack">
      <Message q={q} />
      {q.data && !rows.length && (
        <p>{t("No saved images here.", "यहाँ कोई तस्वीर नहीं है।")}</p>
      )}
      {rows.map((x) => (
        <button
          key={x.id}
          disabled={disabled}
          className="light savedRow"
          onClick={() => select(x.id)}
        >
          <span>
            {x.original_filename}
            <small>{localTime(lang, x.created_at)}</small>
          </span>
          <ChevronRight />
        </button>
      ))}
      {offset > 0 && (
        <button
          disabled={disabled}
          className="light"
          onClick={() => set(offset - 10)}
        >
          {t("Newer", "नई तस्वीरें")}
        </button>
      )}
      {rows.length === 10 && (
        <button
          disabled={disabled}
          className="light"
          onClick={() => set(offset + 10)}
        >
          {t("Older", "पुरानी तस्वीरें")}
        </button>
      )}
    </div>
  );
}
function Photo({ pack, t, submit, disabled }: any) {
  const [file, set] = useState<File>(),
    [history, toggle] = useState(false),
    [preview, url] = useState("");
  useEffect(() => {
    if (!file) return;
    const u = URL.createObjectURL(file);
    url(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  const allowed =
    file &&
    ["image/png", "image/jpeg"].includes(file.type) &&
    file.size > 0 &&
    file.size <= 10485760;
  return (
    <>
      <p>
        {pack
          ? t(
              "Show the name and strength on one medicine pack.",
              "एक दवा के पैकेट पर नाम और ताकत साफ़ दिखनी चाहिए।",
            )
          : t(
              "Use a clear photo of the whole prescription.",
              "पूरे पर्चे की साफ़ तस्वीर चुनें।",
            )}
      </p>
      <label className="photoPick">
        {pack ? <PackageOpen /> : <FileImage />}
        {file
          ? t("Change photo", "तस्वीर बदलें")
          : t("Choose a photo", "तस्वीर चुनें")}
        <input
          disabled={disabled}
          type="file"
          accept="image/jpeg,image/png"
          onChange={(e) => {
            set(e.target.files?.[0]);
            toggle(false);
          }}
        />
      </label>
      {file && !allowed && (
        <p role="alert">
          {t("Choose a JPG or PNG up to 10 MB.", "10 MB तक की JPG या PNG चुनें।")}
        </p>
      )}
      {allowed && (
        <>
          <img
            src={preview || undefined}
            alt={t("Selected photo", "चुनी हुई तस्वीर")}
          />
          <button disabled={disabled} onClick={() => submit(file)}>
            {pack
              ? t("Compare this pack", "इस पैकेट का मिलान करें")
              : t("Read my prescription", "मेरा पर्चा पढ़ें")}
          </button>
        </>
      )}
      <button
        disabled={disabled}
        className="light"
        aria-expanded={history}
        onClick={() => toggle(!history)}
      >
        {t("Use a saved photo", "पहले की तस्वीर चुनें")}
      </button>
      {history && (
        <Saved pack={pack} disabled={disabled} t={t} select={submit} />
      )}
    </>
  );
}
export function Guide() {
  const { lang } = useSettings(),
    t = (en: string, hi: string) => (lang === "hi" ? hi : en);
  const [advanced, more] = useState(false),
    [rx, setRx] = useState<any>(),
    [run, setRun] = useState<any>(),
    [item, pick] = useState<any>(),
    [pack, setPack] = useState<any>(),
    [match, result] = useState<any>(),
    [draft, save] = useState<any>();
  const [error, fail] = useState(""),
    [stage, show] = useState(""),
    [elapsed, seconds] = useState(0);
  const job = useSyncExternalStore(watchScans, currentScan);
  const busy = !!job || !!stage;
  const heading = useRef<HTMLHeadingElement>(null),
    mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (!job) return;
    seconds(0);
    const i = setInterval(
      () => seconds(Math.floor((Date.now() - job.start) / 1000)),
      1000,
    );
    return () => clearInterval(i);
  }, [job]);
  const step = match ? 3 : item ? 2 : 1;
  const title = draft
    ? t("Draft saved", "ड्राफ़्ट सहेजा गया")
    : match
      ? t("Your comparison", "मिलान का नतीजा")
      : item
        ? t("Check the medicine pack", "दवा का पैकेट जाँचें")
        : run
          ? t("Which medicine?", "कौन सी दवा?")
          : t("Start with your prescription", "अपने पर्चे से शुरू करें");
  useEffect(() => {
    if (!busy && !advanced) heading.current?.focus({ preventScroll: true });
    if (!busy) window.scrollTo(0, 0);
  }, [title, busy, advanced]);
  const read = (x: any, k: string) => readings(x?.fields?.[k]).join(" / ");
  const name = (x: any) =>
    read(x, "medicine_name") || t("Name unclear", "नाम स्पष्ट नहीं है");
  const detail = (x: any) =>
    ["strength", "dosage_form"]
      .map((k) => read(x, k))
      .filter(Boolean)
      .join(" · ");
  function clear() {
    setRx(null);
    setRun(null);
    pick(null);
    setPack(null);
    result(null);
    save(null);
    fail("");
  }
  async function work(label: string, fn: (check: () => void) => Promise<void>) {
    if (busy) return;
    const stamp = session();
    const check = () => {
      if (!mounted.current || stamp !== session())
        throw Error("Session changed");
    };
    fail("");
    show(label);
    try {
      await scanOnce(label, () => fn(check));
    } catch (e: any) {
      if (mounted.current) fail(e.message);
    } finally {
      if (mounted.current) show("");
    }
  }
  async function photo(source: File | number, isPack: boolean) {
    const path = isPack ? "packaging" : "prescriptions";
    if (typeof source === "number") return api(path + "/" + source);
    const body = new FormData();
    body.append("file", source);
    if (isPack) body.append("packaging_type", "unknown");
    return reusePhoto(
      path,
      source,
      () => api(path + "/upload", "POST", body),
      () =>
        window.confirm(
          t(
            "Identical image already scanned. OK reuses the saved scan. Cancel runs a new scan.",
            "यही तस्वीर पहले पढ़ी जा चुकी है। OK से पिछली जाँच लें। Cancel से फिर जाँचें।",
          ),
        ),
    );
  }
  function prescription(source: File | number) {
    void work(t("Reading your prescription", "पर्चा पढ़ रहे हैं"), async (check) => {
      const doc = await photo(source, false);
      check();
      if (!doc?.id) throw Error("Check saved photos before retrying.");
      setRx(doc);
      show(t("Finding medicines", "दवाएँ खोज रहे हैं"));
      const base = "prescriptions/" + doc.id;
      const previous = list(
        await api(base + "/extractions?limit=100&offset=0"),
      );
      check();
      const latest = previous.sort((a, b) => b.id - a.id)[0];
      const r = latest
        ? await api(base + "/extractions/" + latest.id)
        : await api(base + "/extract", "POST");
      check();
      if (r?.prescription_id !== doc.id || !Array.isArray(r.items))
        throw Error("Could not validate extraction.");
      r.items.forEach(rememberItem);
      setRun(r);
      if (r.items.length === 1) pick(r.items[0]);
    });
  }
  function packaging(source: File | number) {
    void work(t("Reading the package", "पैकेट पढ़ रहे हैं"), async (check) => {
      const scan = await photo(source, true);
      check();
      if (!scan?.id) throw Error("Check saved photos before retrying.");
      setPack(scan);
      show(t("Comparing the two labels", "मिलान कर रहे हैं"));
      const pair = {
        prescription_item_id: item.id,
        packaging_scan_id: scan.id,
      };
      const response = await api("verifications/", "POST", pair);
      check();
      if (!samePair(response, item.id, scan.id))
        throw Error("Unexpected comparison. Review history.");
      result(response);
    });
  }
  function makeDraft() {
    void work(t("Saving a draft", "ड्राफ़्ट सहेज रहे हैं"), async (check) => {
      if (!samePair(match, item.id, pack.id) || !canDraft(match.result)) return;
      const d = await api("profiles/", "POST", {
        item_id: item.id,
        verification_id: match.id,
      });
      check();
      if (!d?.id || d.item_id !== item.id)
        throw Error("Check Medicines before retrying.");
      rememberItem(item);
      save(d);
    });
  }
  if (advanced)
    return (
      <div className="stack">
        <button className="light" disabled={busy} onClick={() => more(false)}>
          <ArrowLeft />
          {t("Guided check", "आसान जाँच")}
        </button>
        <Scan />
      </div>
    );
  const checks = match?.comparison?.checks ?? {};
  const summary =
    match?.result === "match"
      ? t("Details match. Review still required.", "विवरण मिले। जाँच अभी बाकी है।")
      : match?.result === "mismatch"
        ? t("The details differ.", "विवरण अलग हैं।")
        : t("We could not confirm a match.", "मिलान की पुष्टि नहीं हो सकी।");
  return (
    <div className="guided stack">
      <div className="steps">
        {[t("Prescription", "पर्चा"), t("Pack", "पैकेट"), t("Review", "जाँच")].map(
          (s, i) => (
            <span
              key={s}
              aria-current={i + 1 === step ? "step" : undefined}
              className={i < step ? "lit" : ""}
            >
              {i + 1} · {s}
            </span>
          ),
        )}
      </div>
      <Panel>
        <h2 ref={heading} tabIndex={-1}>
          {title}
        </h2>
        {error && (
          <div role="alert">
            {t(
              "Could not finish. Check saved photos or Medicines before trying again.",
              "काम पूरा नहीं हुआ। दोबारा कोशिश से पहले सहेजी तस्वीरें या दवाइयाँ देखें।",
            )}
            <details>
              <summary>{t("Error details", "त्रुटि का विवरण")}</summary>
              {localError(lang, error)}
            </details>
          </div>
        )}
        {busy && (
          <div className="result">
            <strong role="status">
              {lang === "hi" && /[A-Za-z]/.test(stage || job?.name || "")
                ? "कृपया प्रतीक्षा करें…"
                : stage || job?.name}
            </strong>{" "}
            · {elapsed}
            {t("s", " सेकंड")}
            <p>
              {t(
                "Keep this tab open. A scan may take a couple of minutes.",
                "यह पेज खुला रखें। स्कैन में कुछ मिनट लग सकते हैं।",
              )}
            </p>
          </div>
        )}
        {!busy && !run && (
          <Photo key="rx" pack={false} t={t} submit={prescription} />
        )}
        {!busy && run && !item && (
          <>
            <p>
              {run.items.length
                ? t(
                    "Choose the medicine printed on the pack.",
                    "पैकेट पर लिखी दवा चुनें।",
                  )
                : t(
                    "No medicine found. Try a clearer photo.",
                    "दवा नहीं मिली। साफ़ तस्वीर चुनें।",
                  )}
            </p>
            {run.items.map((x: any, i: number) => (
              <button className="light" key={x.id} onClick={() => pick(x)}>
                {i + 1}. {name(x)} · {detail(x)}
                <ChevronRight />
              </button>
            ))}
          </>
        )}
        {!busy && item && (
          <>
            <div className="drug">
              <small>{t("Read from your prescription", "पर्चे से पढ़ा गया")}</small>
              <h3>{name(item)}</h3>
              <strong>{detail(item)}</strong>
              <p>
                {["dosage", "frequency", "duration"]
                  .map((k) => read(item, k))
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>
            {!match && (
              <>
                <p>
                  {t(
                    "Check the name and strength against your prescription before continuing.",
                    "आगे बढ़ने से पहले पर्चे पर दवा का नाम और ताकत जाँचें।",
                  )}
                </p>
                <Photo key="pack" pack t={t} submit={packaging} />
                {run.items.length > 1 && (
                  <button
                    className="light"
                    onClick={() => {
                      pick(null);
                      setPack(null);
                      fail("");
                    }}
                  >
                    {t("Choose another medicine", "दूसरी दवा चुनें")}
                  </button>
                )}
              </>
            )}
            {match && (
              <>
                <p>
                  {t("Package text", "पैकेट का पाठ")} ·{" "}
                  {pack.ocr_text?.split("\n")[0]}
                </p>
                <div className="result">
                  <strong>
                    <TriangleAlert size={21} /> {summary}
                  </strong>
                  {Object.entries({
                    strength: t("Strength", "ताकत"),
                    dosage_form: t("Medicine form", "दवा का रूप"),
                    ingredients: t("Ingredients", "घटक"),
                    release_formulation: t(
                      "Release type",
                      "दवा निकलने का प्रकार",
                    ),
                  }).map(([k, label]) => (
                    <div className="guideCheck" key={k}>
                      {label}
                      <b>
                        {checks[k] === "match"
                          ? t("Matches", "मिला")
                          : checks[k] === "mismatch"
                            ? t("Differs", "अलग")
                            : t("Unclear", "अस्पष्ट")}
                      </b>
                    </div>
                  ))}
                  <p>
                    {t(
                      "Ask a pharmacist to check the prescription and pack. This result does not authorize a dose.",
                      "फार्मासिस्ट से पर्चा और पैकेट जँचवाएँ। यह नतीजा दवा लेने की अनुमति नहीं है।",
                    )}
                  </p>
                </div>
                {draft ? (
                  <a href={"#medications/" + draft.id}>
                    {t("View draft in Medicines", "दवाइयों में ड्राफ़्ट देखें")} →
                  </a>
                ) : (
                  <>
                    {canDraft(match.result) && (
                      <button onClick={makeDraft}>
                        {t("Save draft for review", "जाँच के लिए ड्राफ़्ट सहेजें")}
                      </button>
                    )}
                    <button
                      className="light"
                      onClick={() => {
                        setPack(null);
                        result(null);
                        fail("");
                      }}
                    >
                      {t("Check another pack", "दूसरा पैकेट जाँचें")}
                    </button>
                  </>
                )}
                <Expand
                  title={t("Technical details", "तकनीकी विवरण")}
                  value={{ item, comparison: match }}
                />
              </>
            )}
          </>
        )}
        {!busy && (rx || error) && (
          <button className="light" onClick={clear}>
            {t("Start over", "फिर शुरू करें")}
          </button>
        )}
      </Panel>
      {!busy && (
        <button className="text" onClick={() => more(true)}>
          {t("Advanced view and history", "विस्तृत जाँच और इतिहास")}
        </button>
      )}
    </div>
  );
}
