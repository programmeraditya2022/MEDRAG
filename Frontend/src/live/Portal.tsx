import { useUI, translate, Locale, localError, localTime } from "./locale";
import { StillLife } from "../components/layout/StillLife";
import { Today } from "./Today";
import { Landing } from "./Welcome";
import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Mic,
  ScanLine,
  CalendarDays,
  Pill,
  Users,
  UserRound,
  Search,
  LogOut,
  Stethoscope,
  Menu,
  X,
  ChevronRight,
  Sun,
  Moon,
  Contrast,
  Type,
  HeartPulse,
  Phone,
  ShieldCheck,
  ArrowRight,
  ClipboardList,
  Boxes,
} from "lucide-react";
import { MedragLogo } from "../components/layout/MedragLogo";
import { api, setToken, session, list } from "./api";
import {
  Settings,
  useLoad,
  useSettings,
  Action,
  Panel,
  Field,
  Message,
  LinkRow,
  Expand,
} from "./Common";
import { Assistant } from "./Assistant";
import { Guide } from "./Guide";
import { Profiles } from "./Records";
import { Planner, Family, Tools, Catalogue } from "./Care";
import "./portal.css";

const nav = [
  ["dashboard", "Overview", "होम", LayoutDashboard],
  ["assistant", "Ask MEDRAG", "सहायक", Mic],
  ["prescription", "Scan & verify", "स्कैन और मिलान", ScanLine],
  ["medications", "Medicines", "दवाइयाँ", Pill],
  ["reminders", "Reminders", "रिमाइंडर", CalendarDays],
  ["refills", "Stock & refills", "दवा का स्टॉक", Boxes],
  ["family", "Caregivers", "देखभालकर्ता", Users],
  ["catalogue", "Catalogue", "दवा सूची", Search],
  ["patient", "My profile", "मेरी प्रोफ़ाइल", UserRound],
  ["research", "Research lab", "शोध", Stethoscope],
] as const;
function Login({ done, expired, hi }: any) {
  const ui = useUI();
  const [register, r] = useState(location.hash === "#register"),
    [notice, n] = useState("");
  return (
    <div className="welcome">
      <div className="story">
        <a href="#home">
          <MedragLogo />
        </a>
        <div>
          <h1>
            {hi ? "आपकी दवाएँ।" : "Your daily"}{" "}
            <em>{hi ? "आपकी भाषा।" : "journal."}</em>
          </h1>
          <p>
            {hi
              ? "अपनी दवाओं का समय याद रखें।"
              : "A quiet place to keep track of your medicines."}
          </p>
        </div>
        <StillLife />
      </div>
      <div className="signin">
        <div className="box">
          <div className="eyebrow">
            <ShieldCheck /> {hi ? "स्थानीय डेमो" : "Local workspace"}
          </div>
          <h2>
            {register
              ? hi
                ? "खाता बनाएं"
                : "Create account"
              : hi
                ? "स्वागत है"
                : "Welcome back"}
          </h2>
          <p>
            {hi ? "केवल डेमो डेटा का उपयोग करें।" : "Use synthetic demo data only."}
          </p>
          {(notice || expired) && (
            <p role="status">
              {ui(notice || "Session expired. Sign in again.")}
            </p>
          )}
          <Action
            key={String(register)}
            label={
              register
                ? hi
                  ? "खाता बनाएं"
                  : "Create account"
                : hi
                  ? "साइन इन"
                  : "Sign in"
            }
            show={false}
            submit={async (f: any) => {
              const id = session();
              if (register) {
                await api("auth/register", "POST", f);
                n("Account created. Sign in to continue.");
                r(false);
                return;
              }
              const v = await api(
                "auth/login",
                "POST",
                new URLSearchParams({
                  username: f.email,
                  password: f.password,
                }),
              );
              if (!v?.access_token || session() !== id) return;
              setToken(v.access_token);
              try {
                done(await api("auth/me"));
              } catch (e) {
                setToken("");
                throw e;
              }
            }}
          >
            {register && <Field name="full_name" minLength={2} />}
            <Field
              name="email"
              label={hi ? "ईमेल" : "Email address"}
              type="email"
              autoComplete="username"
              placeholder="you@example.com"
            />
            <Field
              name="password"
              label={hi ? "पासवर्ड" : "Password"}
              type="password"
              minLength={8}
              maxLength={128}
              autoComplete={register ? "new-password" : "current-password"}
            />
          </Action>
          <button
            className="text"
            onClick={() => {
              r(!register);
              n("");
            }}
          >
            {register
              ? hi
                ? "साइन इन"
                : "Back to sign in"
              : hi
                ? "नया खाता बनाएं"
                : "Create a new account"}{" "}
            <ArrowRight />
          </button>
          <small>
            {hi
              ? "पेज रीफ़्रेश करने पर साइन आउट हो जाएगा।"
              : "Refreshing the page signs you out."}
          </small>
        </div>
      </div>
    </div>
  );
}
function Profile() {
  const ui = useUI();
  const { patient, user, reload, change, lang } = useSettings();
  return (
    <Panel title={patient ? "Edit patient profile" : "Create patient profile"}>
      <p>
        {user.email} {ui("· Account #")}
        {user.id} {patient && ui("· Patient #") + patient.id}
      </p>
      <Action
        label="Save profile"
        submit={(f: any) =>
          api(
            patient ? "patients/me" : "patients/",
            patient ? "PATCH" : "POST",
            { ...f, date_of_birth: f.date_of_birth || null },
          )
        }
        after={(v: any) => {
          if (v?.preferred_language) {
            localStorage.setItem("mr17-language", v.preferred_language);
            change(v.preferred_language);
          }
          reload();
        }}
      >
        <Field
          name="full_name"
          defaultValue={patient?.full_name || user.full_name}
        />
        <Field
          name="date_of_birth"
          type="date"
          required={false}
          defaultValue={patient?.date_of_birth}
        />
        <Field
          name="preferred_language"
          options={["en", "hi"]}
          defaultValue={patient?.preferred_language || lang}
        />
      </Action>
    </Panel>
  );
}
function Workspace({ user, logout, lang, change }: any) {
  const ui = useUI();
  const q = useLoad("patients/me", 0, true),
    [hash, h] = useState(location.hash.slice(1)),
    [open, toggle] = useState(false);
  useEffect(() => {
    function move() {
      h(location.hash.slice(1));
      toggle(false);
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", move);
    return () => window.removeEventListener("hashchange", move);
  }, []);
  useEffect(() => {
    if (q.data?.preferred_language && !localStorage.getItem("mr17-language"))
      change(q.data.preferred_language);
  }, [q.data]);
  const hi = lang === "hi",
    route = hash.split("/")[0],
    active = nav.find((x) => x[0] === route) || nav[0];
  useEffect(() => {
    const close = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") toggle(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);
  const pages: any = {
    dashboard: <Today />,
    assistant: <Assistant />,
    patient: <Profile />,
    prescription: <Guide />,
    medications: <Profiles />,
    reminders: <Planner />,
    refills: <Planner stock />,
    family: <Family />,
    catalogue: <Catalogue />,
    research: <Tools />,
  };
  return (
    <Settings.Provider
      value={{ user, patient: q.data, reload: q.refresh, lang, change }}
    >
      <div className="shell">
        {open && (
          <button
            className="shade"
            aria-label={ui("Close menu")}
            onClick={() => toggle(false)}
          />
        )}
        <aside className={open ? "opened" : ""}>
          <MedragLogo showSubtitle={false} />
          <nav>
            {nav.map(([id, en, hn, I]) => (
              <a
                key={id}
                href={"#" + id}
                onClick={() => toggle(false)}
                aria-current={id === active[0] ? "page" : undefined}
              >
                <I />
                {hi ? hn : en}
              </a>
            ))}
          </nav>
          <button className="light" onClick={logout}>
            <LogOut />
            {hi ? "साइन आउट" : "Sign out"}
          </button>
        </aside>
        <div className="desk">
          <header>
            <button
              className="icon menu"
              aria-label={ui("Menu")}
              aria-expanded={open}
              onClick={() => toggle(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
            <h2>{active[hi ? 2 : 1]}</h2>
          </header>
          <main key={hash}>
            <div className="notice">
              <ShieldCheck />{" "}
              {hi
                ? "केवल डेमो डेटा • चिकित्सा उपयोग के लिए नहीं • भारतीय समय"
                : "Synthetic data only · Development preview · Times in IST"}
            </div>
            <Message q={q} />
            {!q.busy &&
              !q.error &&
              (!q.data &&
              ["prescription", "medications", "reminders", "refills"].includes(
                route,
              ) ? (
                <Profile />
              ) : (
                pages[active[0]]
              ))}
            <footer>
              <Phone />{" "}
              {hi
                ? "आपात स्थिति में भारत में 112 पर कॉल करें।"
                : "Emergency in India? Call 112."}{" "}
              <a href="tel:112">112</a>
            </footer>
          </main>
        </div>
      </div>
    </Settings.Provider>
  );
}
export default function Portal() {
  const [screen, go] = useState(location.hash.slice(1));
  useEffect(() => {
    const hash = () => {
      go(location.hash.slice(1));
      if (location.hash !== "#features") window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", hash);
    return () => window.removeEventListener("hashchange", hash);
  }, []);
  const [user, u] = useState<any>(null),
    [expired, e] = useState(false),
    [lang, l] = useState(() =>
      localStorage.getItem("mr17-language") === "hi" ? "hi" : "en",
    ),
    [dark, d] = useState(localStorage.getItem("mr17-dark") === "yes"),
    [large, s] = useState(localStorage.getItem("mr17-large") === "yes"),
    [contrast, c] = useState(localStorage.getItem("mr17-contrast") === "yes");
  const ui = (key: string) => translate(lang, key);
  function changeLanguage(next: string) {
    localStorage.setItem("mr17-language", next);
    l(next);
  }
  function logout() {
    setToken("");
    u(null);
    location.hash = "";
  }
  useEffect(() => {
    const fn = () => {
      logout();
      location.hash = "login";
      e(true);
    };
    window.addEventListener("medrag-expired", fn);
    return () => window.removeEventListener("medrag-expired", fn);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.classList.toggle("elderly-large-text", large);
    document.documentElement.lang = lang;
    document.title =
      lang === "hi" ? "Medrag · दवा की डायरी" : "Medrag · Medication journal";
    for (const [k, v] of Object.entries({ dark, large, contrast }))
      localStorage.setItem("mr17-" + k, v ? "yes" : "no");
  }, [large, dark, lang, contrast]);
  if (!user && ["", "home", "features"].includes(screen))
    return (
      <Locale.Provider value={lang}>
        <Landing
          lang={lang}
          change={changeLanguage}
          theme={dark ? "dark" : "light"}
          toggleTheme={() => d(!dark)}
        />
      </Locale.Provider>
    );
  return (
    <Locale.Provider value={lang}>
      <div className={"portal " + (contrast ? "contrast" : "")}>
        <div className="prefs">
          <button
            className="icon"
            aria-label={ui("Large text")}
            aria-pressed={large}
            onClick={() => s(!large)}
          >
            <Type />
          </button>
          <button
            className="icon"
            aria-label={ui("High contrast")}
            aria-pressed={contrast}
            onClick={() => c(!contrast)}
          >
            <Contrast />
          </button>
          <button
            className="icon"
            aria-label={ui("Dark mode")}
            aria-pressed={dark}
            onClick={() => d(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <button
            className="light"
            onClick={() => changeLanguage(lang === "en" ? "hi" : "en")}
          >
            {lang === "en" ? "हिन्दी" : "English"}
          </button>
        </div>
        {user ? (
          <Workspace user={user} logout={logout} lang={lang} change={l} />
        ) : (
          <Login
            hi={lang === "hi"}
            expired={expired}
            done={(v: any) => {
              location.hash = nav.some(
                (item) => item[0] === screen.split("/")[0],
              )
                ? screen
                : "dashboard";
              u(v);
              e(false);
            }}
          />
        )}
      </div>
    </Locale.Provider>
  );
}
