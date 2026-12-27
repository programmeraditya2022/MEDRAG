import { safeSource } from "./workflow";
import { useUI, translate, Locale, localError, localTime } from "./locale";
import { useState, useRef, useEffect } from "react";
import { Mic, Square, Send, Volume2 } from "lucide-react";
import { Panel, useSettings, useLoad, Expand } from "./Common";
import { api } from "./api";

async function wav(blob: Blob) {
  const ctx = new AudioContext();
  try {
    const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
    if (decoded.duration < 0.5 || decoded.duration > 25)
      throw Error("Choose between 0.5 and 25 seconds.");
    const count = Math.floor(decoded.duration * 16000),
      offline = new OfflineAudioContext(1, count, 16000);
    const input = offline.createBufferSource();
    input.buffer = decoded;
    input.connect(offline.destination);
    input.start();
    const samples = (await offline.startRendering()).getChannelData(0);
    const bytes = new DataView(new ArrayBuffer(44 + count * 2));
    function text(i: number, s: string) {
      for (const c of s) bytes.setUint8(i++, c.charCodeAt(0));
    }
    function num(i: number, n: number) {
      bytes.setUint32(i, n, true);
    }
    text(0, "RIFF");
    num(4, 36 + count * 2);
    text(8, "WAVEfmt ");
    num(16, 16);
    num(20, 65537);
    num(24, 16000);
    num(28, 32000);
    num(32, 1048578);
    text(36, "data");
    num(40, count * 2);
    samples.forEach((s, i) =>
      bytes.setInt16(
        44 + 2 * i,
        Math.round(Math.max(-1, Math.min(1, s)) * 32767),
        true,
      ),
    );
    return new Blob([bytes.buffer], { type: "audio/wav" });
  } finally {
    await ctx.close();
  }
}
export function Assistant() {
  const ui = useUI();
  const { lang } = useSettings();
  const [text, t] = useState("");
  const [voice, v] = useState(false);
  const [spoken, s] = useState(false);
  const [alert, a] = useState("");
  return (
    <Conversation
      key={lang}
      lang={lang}
      alert={alert}
      a={a}
      text={text}
      t={t}
      voice={voice}
      v={v}
      spoken={spoken}
      s={s}
    />
  );
}
function Conversation({
  alert,
  a,
  lang,
  text,
  t,
  voice,
  v,
  spoken,
  s,
}: {
  alert: string;
  a: (x: string) => void;
  lang: string;
  text: string;
  t: (x: string) => void;
  voice: boolean;
  v: (x: boolean) => void;
  spoken: boolean;
  s: (x: boolean) => void;
}) {
  const ui = useUI();
  const hi = lang === "hi",
    [confirmed, c] = useState(false),
    [status, b] = useState(""),
    [err, e] = useState(""),
    [result, r] = useState<any>(),
    [question, q] = useState("");
  const mic = useRef<MediaRecorder | null>(null),
    live = useRef(true),
    timer = useRef(0);
  const examples = useLoad("rag/questions?language=" + lang);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      clearTimeout(timer.current);
      const m = mic.current;
      if (m) {
        m.onstop = null;
        m.stream.getTracks().forEach((x) => x.stop());
      }
    };
  }, []);
  async function recognize(blob: Blob) {
    b("Transcribing…");
    e("");
    r(null);
    s(true);
    c(false);
    try {
      const f = new FormData();
      f.append("file", await wav(blob), "voice.wav");
      if (!live.current) return;
      const data = await api("voice/transcribe?language=" + lang, "POST", f);
      if (!live.current) return;
      t(data.text);
      v(true);
      a(data.emergency_warning || "");
    } catch (x: any) {
      if (!live.current) return;
      e(x.message);
    } finally {
      b("");
    }
  }
  async function record() {
    if (mic.current) {
      mic.current.stop();
      b("Finishing…");
      return;
    }
    b("Requesting microphone…");
    e("");
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!live.current) {
        stream.getTracks().forEach((x) => x.stop());
        return;
      }
      const m = new MediaRecorder(stream),
        parts: Blob[] = [];
      mic.current = m;
      m.ondataavailable = (x) => {
        if (x.data.size) parts.push(x.data);
      };
      m.onstop = () => {
        clearTimeout(timer.current);
        mic.current = null;
        m.stream.getTracks().forEach((x) => x.stop());
        if (live.current) void recognize(new Blob(parts, { type: m.mimeType }));
      };
      m.start();
      b("Recording…");
      timer.current = window.setTimeout(() => {
        if (m.state === "recording") m.stop();
      }, 23000);
    } catch {
      stream?.getTracks().forEach((x) => x.stop());
      mic.current = null;
      b("");
      e(
        "Microphone unavailable. Allow microphone access or upload a WAV file.",
      );
    }
  }
  async function ask() {
    q(text);
    e("");
    b("Checking evidence…");
    r(null);
    try {
      const body = { question: text.trim(), language: lang };
      const answer = spoken
        ? await api("voice/ask", "POST", { ...body, confirmed: true })
        : { rag: await api("rag/ask", "POST", body) };
      r(answer);
    } catch (x: any) {
      e(x.message);
    } finally {
      b("");
    }
  }
  const rag = result?.rag;
  return (
    <div className="stack">
      <Panel title={hi ? "दवा से जुड़ा सवाल पूछें" : "Ask about a medicine"}>
        <p>
          {hi
            ? "दवा का नाम और सवाल ज़रूर जाँचें।"
            : "Check the medicine name and wording before sending. Record up to 23 seconds."}
        </p>
        <div className="line">
          <button
            onClick={record}
            disabled={!!status && status !== "Recording…"}
          >
            {status === "Recording…" ? (
              <>
                <Square />
                {ui("Stop")}
              </>
            ) : (
              <>
                <Mic />
                {hi ? "बोलें" : "Record"}
              </>
            )}
          </button>
          <label className="translated-file">
            <span>{ui("Upload audio")}</span>
            <input
              type="file"
              accept="audio/*"
              disabled={!!status}
              onChange={(ev) => {
                const f = ev.target.files?.[0];
                ev.target.value = "";
                if (!f) return;
                if (f.size > 4_000_000) {
                  e("Maximum input 4 MB");
                  return;
                }
                void recognize(f);
              }}
            />
          </label>
        </div>
        {alert && <p role="alert">{alert}</p>}
        <label>
          {hi ? "आपका सवाल" : "Your question"}
          <textarea
            rows={3}
            maxLength={250}
            disabled={!!status}
            value={text}
            onChange={(ev) => {
              t(ev.target.value);
              c(false);
            }}
            placeholder={
              hi ? "पैरासिटामोल क्या है?" : "What is paracetamol used for?"
            }
          />
        </label>
        {voice && (
          <label className="check">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(ev) => c(ev.target.checked)}
            />
            {hi
              ? "मैंने सवाल जाँच लिया है"
              : "I checked the transcript and medicine name"}
          </label>
        )}
        <div className="line">
          <label className="check">
            <input
              type="checkbox"
              checked={spoken}
              onChange={(ev) => s(ev.target.checked)}
            />
            <Volume2 />
            {hi ? "आवाज़ में जवाब" : "Include audio"}
          </label>
          <button
            onClick={ask}
            disabled={
              !!status || text.trim().length < 3 || (voice && !confirmed)
            }
          >
            <Send />
            {hi ? "पूछें" : "Ask MEDRAG"}
          </button>
        </div>
        <p role="status">{ui(status)}</p>
        {err && <p role="alert">{localError(lang, err)}</p>}
      </Panel>
      {rag && (
        <Panel title={question}>
          <p
            className="answer"
            role={rag.reason === "emergency" ? "alert" : "status"}
          >
            {rag.answer}
          </p>
          {result.audio_wav_base64 ? (
            <audio
              controls
              src={"data:audio/wav;base64," + result.audio_wav_base64}
            />
          ) : (
            result.audio_status?.startsWith("unavailable") && (
              <p>{ui("Audio unavailable. Text response shown.")}</p>
            )
          )}
          {rag.citations?.map((x: any) => (
            <div key={x.chunk_id}>
              <a href={safeSource(x.url)} target="_blank" rel="noreferrer">
                {x.publisher} · {x.title}
              </a>{" "}
              · {ui(x.review_status?.replaceAll("_", " "))}
            </div>
          ))}
          <small>{rag.consultation_guidance}</small>
        </Panel>
      )}
      <Panel title={hi ? "उदाहरण" : "Try a question"}>
        <div className="chips">
          {[
            ...(Array.isArray(examples.data?.topics)
              ? examples.data.topics
              : []
            )
              .map((x: any) => x.questions?.[0])
              .filter(Boolean),
            hi ? "सेटिरिज़िन कैसे काम करती है?" : "How does cetirizine work?",
          ].map((x) => (
            <button
              className="light"
              disabled={!!status}
              key={x}
              onClick={() => {
                t(x);
                v(false);
                a("");
                r(null);
              }}
            >
              {x}
            </button>
          ))}
        </div>
      </Panel>
    </div>
  );
}
