import test from "node:test";
import assert from "node:assert/strict";
import { api, setToken, list, pretty, ist, session } from "../src/live/api.ts";
const reply = (x, status = 200) => new Response(JSON.stringify(x), { status });
test("Login uses form encoding and no existing credentials", async () => {
  global.fetch = async (url, r) => {
    assert.equal(url, "/api/v1/auth/login");
    assert.equal(r.headers.has("Authorization"), false);
    assert.equal(r.body.get("username"), "demo");
    assert.equal(r.cache, "no-store");
    assert.equal(r.credentials, "omit");
    return reply({ access_token: "test" });
  };
  assert.equal(
    (await api("auth/login", "POST", new URLSearchParams({ username: "demo" })))
      .access_token,
    "test",
  );
});
test("In-memory bearer and bilingual JSON", async () => {
  setToken("test");
  global.fetch = async (url, r) => {
    assert.equal(r.headers.get("Authorization"), "Bearer test");
    assert.equal(JSON.parse(r.body).language, "hi");
    assert.equal(r.method, "POST");
    return reply({ answer: "डेमो" });
  };
  assert.equal(
    (await api("rag/ask", "POST", { language: "hi" })).answer,
    "डेमो",
  );
});
test("Browser sets file upload boundaries", async () => {
  global.fetch = async (url, r) => {
    assert.ok(r.body instanceof FormData);
    assert.equal(r.headers.has("Content-Type"), false);
    return reply({ id: 1 });
  };
  await api("packaging/upload", "POST", new FormData());
});
test("Original image binary response", async () => {
  global.fetch = async () => new Response(new Blob(["ok"]));
  assert.equal((await api("originals/rx/1", "GET", undefined, true)).size, 2);
});
test("Invalid input preserves field errors", async () => {
  global.fetch = async () =>
    reply({ detail: [{ loc: ["body", "name"], msg: "Invalid" }] }, 422);
  await assert.rejects(api("patients/"), /name Invalid/);
});
test("Expiry triggers sign-out", async () => {
  global.window = new EventTarget();
  let fired = false;
  window.addEventListener("medrag-expired", () => {
    fired = true;
    setToken("");
  });
  global.fetch = async () => reply({}, 401);
  await assert.rejects(api("auth/me"));
  assert.ok(fired);
});
test("Session change invalidates stale requests", async () => {
  const n = session();
  global.fetch = async () => {
    setToken("");
    return reply({});
  };
  await assert.rejects(api("profiles/"), /Session changed/);
  assert.ok(session() > n);
});
test("No silent retries of uncertain writes", async () => {
  let n = 0;
  global.fetch = async () => {
    n++;
    throw Error();
  };
  await assert.rejects(
    api("reminders/schedules", "POST", {}),
    /Connection interrupted/,
  );
  assert.equal(n, 1);
});
test("Reject HTML instead of JSON", async () => {
  global.fetch = async () => new Response("<html>");
  await assert.rejects(api("health"), /Unexpected response/);
});
test("List envelopes and Indian time", () => {
  assert.deepEqual(list({ schedules: [1] }), [1]);
  assert.deepEqual(list([2]), [2]);
  assert.equal(pretty("missed_dose"), "Missed dose");
  assert.match(ist("2026-01-01T00:00:00Z"), /5:30/);
});

import { currentScan, scanOnce, watchScans } from "../src/live/scanGate.ts";
test("Concurrent scan never submits and is not silently queued", async () => {
  let release;
  let writes = 0;
  const changes = [];
  const stop = watchScans(() => changes.push(currentScan()?.name));
  const request = scanOnce(
    "Prescription",
    () =>
      new Promise((resolve) => {
        release = resolve;
      }),
  );
  await assert.rejects(
    scanOnce("Packaging", async () => ++writes),
    /Wait/,
  );
  release(15);
  assert.equal(await request, 15);
  assert.equal(writes, 0);
  assert.deepEqual(changes, ["Prescription", undefined]);
  stop();
});
test("Failed scan releases both forms", async () => {
  await assert.rejects(
    scanOnce("Packaging", async () => {
      throw Error("offline");
    }),
    /offline/,
  );
  assert.equal(currentScan(), null);
  assert.equal(await scanOnce("Prescription", async () => 17), 17);
});
test("Timeout prompts history check without retry", async () => {
  global.fetch = async () => {
    throw new DOMException("elapsed", "TimeoutError");
  };
  await assert.rejects(
    api("prescriptions/upload", "POST", new FormData()),
    /Check history/,
  );
});

import { readings, samePair } from "../src/live/observations.ts";
test("Read observation arrays and retain differing values", () => {
  assert.deepEqual(readings([{ value: "A" }, { value: "B" }]), ["A", "B"]);
  assert.deepEqual(readings([{ value: { raw: "500 mg" } }]), ["500 mg"]);
  assert.deepEqual(readings([{ value: { amount: "1", unit: "tablet" } }]), [
    "1 tablet",
  ]);
  assert.deepEqual(readings([]), []);
});
test("Reject comparison for a different item or package", () => {
  const row = { id: 4, prescription_item_id: 11, packaging_scan_id: 3 };
  assert.ok(samePair(row, 11, 3));
  assert.equal(samePair(row, 10, 3), false);
  assert.equal(samePair(row, 11, 4), false);
});

import { translate, localError, localTime } from "../src/live/locale.ts";
test("Medicine editor labels switch without changing English", () => {
  for (const key of [
    "Medication profiles",
    "Profile #4 · Draft",
    "Correct profile",
    "Strength",
    "Dosage form",
    "Frequency",
    "Reason",
    "Revision history",
    "v3 · correct",
    "Private",
  ]) {
    assert.match(translate("hi", key), /[\u0900-\u097f]/);
    assert.equal(translate("en", key), key);
  }
});
test("Hindi schedule fields and outcome options", () => {
  for (const key of [
    "Schedule details",
    "Time 1",
    "Schedule id",
    "Refill threshold",
    "Units per dose",
    "taken",
    "skipped",
    "missed",
    "Review timing",
    "Record an event",
    "New schedule · Asia/Kolkata",
  ])
    assert.doesNotMatch(translate("hi", key), /[a-zA-Z]/);
});
test("Hindi gateway errors keep their HTTP code", () => {
  assert.match(localError("hi", "Request failed (502)"), /सर्वर.*502/);
  assert.equal(
    localError("en", "Request failed (502)"),
    "Request failed (502)",
  );
});
test("Confirmations preserve identifiers and amounts remain untouched", () => {
  assert.match(translate("hi", "Confirm profile #42?"), /42/);
  assert.match(translate("hi", "Record event #99 as missed?"), /99.*छूट गई/);
  assert.equal(
    translate("hi", "Demo Paracetamol 500 mg"),
    "Demo Paracetamol 500 mg",
  );
  assert.match(localTime("hi", "2026-01-01T00:00:00Z"), /भारतीय समय/);
});

import {
  eligible,
  canDraft,
  safeSource,
  schedulePayload,
} from "../src/live/workflow.ts";
const profile = {
  id: 4,
  state: "confirmed",
  version: 2,
  scheduling_allowed: true,
  details: { medicine_name: "Sample A" },
};
const form = {
  reviewed: "on",
  start_date: "2027-01-01",
  end_date: "2027-01-02",
  initial_stock: "12",
  refill_threshold: "2",
  units_per_dose: "1",
  time0: "20:00",
  time1: "08:00",
};
test("Reject draft, revoked scheduling, missing fields and stale versions", () => {
  for (const override of [
    { state: "draft" },
    { state: "discontinued" },
    { scheduling_allowed: false },
    { scheduling_allowed: undefined },
    { details: {} },
    { version: 1 },
    { id: 9 },
  ]) {
    assert.equal(eligible({ ...profile, ...override }, "4", "2"), false);
  }
});
test("Schedule is built from server profile and manually reviewed times", () => {
  const payload = schedulePayload(
    profile,
    "4",
    "2",
    { ...form, profile_id: "9" },
    2,
  );
  assert.equal(payload.profile_id, 4);
  assert.equal(payload.profile_version, 2);
  assert.deepEqual(payload.reminder_times, ["08:00", "20:00"]);
  assert.equal(payload.notify_caregiver, false);
  assert.equal(payload.timezone, "Asia/Kolkata");
});
test("Require explicit review, distinct times and valid inventory", () => {
  for (const override of [
    { reviewed: "" },
    { time1: "20:00" },
    { time1: "25:00" },
    { end_date: "2026-12-01" },
    { initial_stock: "-1" },
    { units_per_dose: "1.5" },
    { refill_threshold: "" },
  ])
    assert.throws(() =>
      schedulePayload(profile, "4", "2", { ...form, ...override }, 2),
    );
});
test("No comparison draft for mismatches or unknown statuses", () => {
  assert.equal(canDraft("match"), true);
  assert.equal(canDraft("inconclusive"), true);
  for (const code of [null, undefined, "mismatch", "error", "unsafe"])
    assert.equal(canDraft(code), false);
});
test("Limit outgoing citation links to HTTPS without embedded credentials", () => {
  assert.equal(
    safeSource("https://example.org/review"),
    "https://example.org/review",
  );
  for (const url of [
    "javascript:void(0)",
    "data:text/plain,hello",
    "https://a:b@example.org",
    "/admin",
    null,
  ])
    assert.equal(safeSource(url), undefined);
});
import {
  prepare,
  lastDay,
  todayIST,
  draftFields,
} from "../src/live/prepare.ts";
import { reusePhoto, rememberItem, sourceFields } from "../src/live/api.ts";
const demo = {
  dosage: "1 tablet",
  dosage_form: "tablet",
  frequency: "twice daily",
  duration: "5 days",
};
test("Dose is separate from strength; no invented time", () =>
  assert.deepEqual(prepare({ ...demo, strength: "500 mg" }), {
    units: "1",
    days: 5,
    count: 2,
    times: [],
  }));
test("No guessing ambiguous instructions", () =>
  assert.deepEqual(
    prepare({
      dosage: "1-2 tablets",
      frequency: "as needed",
      timing: "morning",
      duration: "5-7 days",
    }),
    { units: "", days: 0, count: 0, times: [] },
  ));
test("Exact clock times only", () =>
  assert.deepEqual(prepare({ ...demo, timing: "8:00 am and 8:00 pm" }).times, [
    "08:00",
    "20:00",
  ]));
test("Conflicting and duplicate times stay blank", () => {
  for (const timing of ["09:00", "08:00, 08:00", "25:00, 10:00"])
    assert.deepEqual(prepare({ ...demo, timing }).times, []);
});
test("Inclusive IST dates", () => {
  assert.equal(todayIST(Date.parse("2026-12-31T19:00Z")), "2027-01-01");
  assert.equal(lastDay("2028-02-27", 5), "2028-03-02");
});
test("Only unique extracted evidence; no guessed route", () => {
  const f = draftFields({
    state: "draft",
    evidence: {
      fields: {
        dosage: { value: { amount: 1, unit: "tablet" } },
        strength: [{ value: "500 mg" }, { value: "250 mg" }],
      },
    },
  });
  assert.equal(f.route, "");
  assert.equal(f.dosage, "1 tablet");
  assert.equal(f.strength, "");
});
test("Reviewed edits have priority", () =>
  assert.equal(
    draftFields(
      { details: { medicine_name: "Reviewed" } },
      { medicine_name: "OCR" },
    ).medicine_name,
    "Reviewed",
  ));
test("Duplicate scan reuses authenticated record only by choice; reset at logout", async () => {
  const file = new File(["image"], "demo.png");
  let uploads = 0;
  const send = async () => ({ id: ++uploads });
  const read = () => reusePhoto("packaging", file, send, () => true);
  const old = global.fetch;
  try {
    setToken("demo");
    rememberItem({ id: 1, fields: demo });
    global.fetch = async (url, opts) => {
      assert.equal(opts.headers.get("Authorization"), "Bearer demo");
      assert.equal(url, "/api/v1/packaging/1");
      return reply({ id: 1 });
    };
    await read();
    await read();
    assert.equal(uploads, 1);
    await reusePhoto("packaging", file, send, () => false);
    assert.equal(uploads, 2);
    setToken("");
    assert.equal(sourceFields(1), undefined);
    await read();
    assert.equal(uploads, 3);
  } finally {
    global.fetch = old;
    setToken("");
  }
});
test("Numeric text from saved runs remains a dose", () =>
  assert.equal(
    draftFields(
      { state: "draft" },
      { dosage: [{ value: { amount: "1", unit: "tablet" } }] },
    ).dosage,
    "1 tablet",
  ));
test("Known Hindi duration, frequency and tablet units", () =>
  assert.deepEqual(
    prepare({
      frequency: "दिन में दो बार",
      duration: "5 दिन",
      dosage: "1 गोली",
      dosage_form: "गोली",
    }),
    { count: 2, days: 5, units: "1", times: [] },
  ));
import { recoverItem } from "../src/live/history.ts";
const saved = { state: "draft", id: 9, item_id: 14, details: {} };
const runPath = "prescriptions/10/extractions";
const historyFixture = {
  "prescriptions/?limit=100&offset=0": [{ id: 10 }],
  [runPath + "?limit=100&offset=0"]: [
    { id: 8, prescription_id: 10 },
    { id: 7, prescription_id: 10 },
  ],
  [runPath + "/8"]: {
    id: 8,
    prescription_id: 10,
    items: [
      { id: 15, extraction_run_id: 8, fields: { medicine_name: "Different" } },
    ],
  },
  [runPath + "/7"]: {
    id: 7,
    prescription_id: 10,
    items: [
      {
        id: 14,
        extraction_run_id: 7,
        fields: { medicine_name: [{ value: "Demo A" }] },
      },
    ],
  },
};
test("After refresh, draft 9 only uses item 14 from its own run", async () => {
  const item = await recoverItem(
    saved,
    async (k) => historyFixture[k],
    () => true,
  );
  const result = draftFields(saved, item.fields);
  assert.equal(result.medicine_name, "Demo A");
  assert.equal(result.route, "");
});
test("No substitution if item or parent differs", async () => {
  const rows = structuredClone(historyFixture);
  rows[runPath + "/7"].prescription_id = 11;
  assert.equal(
    await recoverItem(
      saved,
      async (k) => rows[k],
      () => true,
    ),
    null,
  );
});
test("Stop history requests on logout", async () => {
  let active = true;
  await assert.rejects(
    recoverItem(
      saved,
      async (k) => {
        active = false;
        return historyFixture[k];
      },
      () => active,
    ),
  );
});
test("Search beyond the first page", async () => {
  const first = Array.from({ length: 100 }, () => ({ id: 99 }));
  const get = async (k) =>
    k === "prescriptions/?limit=100&offset=0"
      ? first
      : k === "prescriptions/?limit=100&offset=100"
        ? [{ id: 10 }]
        : historyFixture[k] || [];
  assert.equal((await recoverItem(saved, get, () => true)).id, 14);
});
import { usableDetail, checkPair } from "../src/live/prepare.ts";
const linked = { verification_id: 7, patient_id: 2, item_id: 12 };
const verified = {
  id: 7,
  patient_id: 2,
  prescription_item_id: 12,
  result: "inconclusive",
};
test("Placeholders do not count as details", () => {
  for (const s of ["Missing", " missing ", "—", "unknown", "N/A"])
    assert.equal(usableDetail(s), "");
});
test("Profile 5 cannot use comparison 7 as a match", () =>
  assert.equal(checkPair(linked, verified), "inconclusive"));
test("Wrong item and unrelated patient cannot authorize a match", () => {
  for (const v of [{ patient_id: 9 }, { prescription_item_id: 14 }, { id: 13 }])
    assert.equal(
      checkPair(linked, { ...verified, result: "match", ...v }),
      "unavailable",
    );
});
test("Match requires exact linked records", () =>
  assert.equal(checkPair(linked, { ...verified, result: "match" }), "match"));
