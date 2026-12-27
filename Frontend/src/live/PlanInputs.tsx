import { useState } from "react";
import { Field, useSettings } from "./Common";
import { prepare, todayIST, lastDay } from "./prepare";
export function PlanInputs({ details }: any) {
  const { lang } = useSettings();
  const t = (en: string, hi: string) => (lang === "hi" ? hi : en);
  const plan = prepare(details);
  const [count, setCount] = useState(
    String(plan.count || plan.times.length || ""),
  );
  const [units, setUnits] = useState(plan.units);
  const [start, setStart] = useState(() => todayIST());
  const [end, setEnd] = useState<string | null>(null);
  const [threshold, setThreshold] = useState<string | null>(null);
  const [stock, setStock] = useState("");
  const daily = Number(units) * Number(count);
  const required = daily * plan.days;
  return (
    <>
      <p>
        {t(
          "Review the suggested start date and all details. Only use times from your verified instructions.",
          "शुरू करने की सुझाई तारीख और सभी विवरण जाँचें। केवल जाँचे हुए निर्देशों के समय चुनें।",
        )}
      </p>
      <div className="grid2">
        <Field
          name="start_date"
          type="date"
          value={start}
          onChange={(e: any) => {
            setStart(e.target.value);
            setEnd(null);
          }}
        />
        <Field
          name="end_date"
          readOnly={!!plan.days}
          type="date"
          min={start}
          value={end ?? lastDay(start, plan.days)}
          onChange={(e: any) => setEnd(e.target.value)}
        />
      </div>
      <Field
        name="times"
        label="Reminders per day"
        options={
          plan.count
            ? [String(plan.count)]
            : [["", t("Choose count", "संख्या चुनें")], "1", "2", "3", "4", "5", "6"]
        }
        value={count}
        onChange={(e: any) => setCount(e.target.value)}
      />
      {Array.from({ length: +count }, (_, i) => (
        <Field
          key={i}
          type="time"
          readOnly={!!plan.times[i]}
          name={"time" + i}
          label={t("Time ", "समय ") + (i + 1)}
          defaultValue={plan.times[i] ?? ""}
        />
      ))}
      <Field
        name="units_per_dose"
        readOnly={!!plan.units}
        type="number"
        max={100}
        value={units}
        onChange={(e: any) => setUnits(e.target.value)}
      />
      <Field
        name="initial_stock"
        type="number"
        min={0}
        max={100000}
        value={stock}
        onChange={(e: any) => setStock(e.target.value)}
      />
      {required > 0 && required <= 100000 && end === null && (
        <button
          type="button"
          className="light"
          onClick={() => setStock(String(required))}
        >
          {t(
            "I counted exactly " + required + " units in stock",
            "मैंने गिना है, मेरे पास ठीक " + required + " इकाइयाँ हैं",
          )}
        </button>
      )}
      <p>
        {t(
          "Stock means units you have now. The suggested alert is one day of supply.",
          "स्टॉक में अभी उपलब्ध मात्रा दर्ज करें। सुझाया अलर्ट एक दिन की बची मात्रा के लिए है।",
        )}
      </p>
      <Field
        name="refill_threshold"
        type="number"
        min={0}
        max={100000}
        value={threshold ?? (daily > 0 ? String(daily) : "")}
        onChange={(e: any) => setThreshold(e.target.value)}
      />
    </>
  );
}
