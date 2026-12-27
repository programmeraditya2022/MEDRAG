import { useUI, translate, Locale, localError, localTime } from "./locale";
import { ArrowRight, ArrowUpRight, Moon, Sun } from "lucide-react";
import { StillLife } from "../components/layout/StillLife";
import { MedragLogo } from "../components/layout/MedragLogo";

const features = [
  [
    "prescription",
    "Read a prescription",
    "Review medicine names and instructions from a sample scan.",
  ],
  [
    "prescription",
    "Check the packaging",
    "Compare the label with the prescription, then review any differences.",
  ],
  [
    "assistant",
    "Ask a question",
    "Explore spoken and written questions in Hindi and English.",
  ],
  [
    "refills",
    "Plan a refill",
    "See the remaining supply alongside your reminders.",
  ],
  [
    "family",
    "Involve a caregiver",
    "Explore sharing options and review who can see your information.",
  ],
  [
    "patient",
    "Set up your profile",
    "Choose your language and review your personal details.",
  ],
];
export function Landing({ theme, toggleTheme, lang, change }: any) {
  const ui = useUI();
  return (
    <div className="mr-public">
      <header>
        <a href="#home">
          <MedragLogo />
        </a>
        <nav>
          <button
            className="mr-lang"
            onClick={() => change(lang === "hi" ? "en" : "hi")}
          >
            {lang === "hi" ? "English" : "हिन्दी"}
          </button>
          <a href="#features">{ui("How it works")}</a>
          <a href="#research">{ui("Research")}</a>
          <button aria-label={ui("Toggle theme")} onClick={toggleTheme}>
            {theme === "light" ? <Moon /> : <Sun />}
          </button>
          <a className="mr-quiet" href="#login">
            {ui("Sign in")}
          </a>
        </nav>
      </header>
      <main>
        <section className="mr-lead">
          <div>
            <div className="mr-kicker">{ui("Medication journal")}</div>
            <h1>
              {ui("What’s next")} <br />
              {ui("for")} <em>{ui("today?")}</em>
            </h1>
            <p>
              {ui(
                "Keep your prescription, daily reminders and refill dates together. Check what you’ve logged and see what’s coming up.",
              )}
            </p>
            <div className="mr-inline">
              <a className="mr-action" href="#register">
                {ui("Create account")} <ArrowRight />
              </a>
              <a href="#assistant">
                {ui("Ask Medrag")} <ArrowUpRight />
              </a>
            </div>
            <small>{ui("Development preview · Synthetic data only")}</small>
          </div>
          <StillLife />
        </section>
        <section id="features">
          <h2>{ui("From the prescription to your daily routine")}</h2>
          <div className="mr-features">
            {features.map(([route, title, desc], i) => (
              <a key={route + i} href={"#" + route}>
                <span>0{i + 1}</span>
                <div>
                  <h3>{ui(title)}</h3>
                  <p>{ui(desc)}</p>
                </div>
                <ArrowUpRight />
              </a>
            ))}
          </div>
        </section>
      </main>
      <footer>
        {ui(
          "Educational prototype. Verify medicine instructions with a pharmacist or doctor.",
        )}
        <a href="#research">{ui("About the research →")}</a>
      </footer>
    </div>
  );
}
