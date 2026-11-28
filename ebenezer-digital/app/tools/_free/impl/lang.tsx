"use client";

import { useEffect, useMemo, useState } from "react";
import { CopyBtn, DownloadBtn } from "../ui";
import { toTamil } from "./tamil";

export function TamilTyping() {
  const [t, setT] = useState("vaNakkam! en peyar ");
  const ta = useMemo(() => toTamil(t), [t]);
  return (
    <div>
      <div className="ft-grid2">
        <label className="ft-field">Type in English letters<textarea className="ft-prose" rows={8} value={t} onChange={(e) => setT(e.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false} /></label>
        <label className="ft-field">Tamil output<textarea className="ft-prose" rows={8} readOnly value={ta} lang="ta" style={{ fontSize: 20 }} /></label>
      </div>
      <div className="ft-row" style={{ marginTop: ".5rem" }}>
        <CopyBtn text={ta} label="Copy Tamil" />
        <DownloadBtn text={ta} name="tamil.txt" />
        <button type="button" className="ft-btn sm" onClick={() => setT("")}>Clear</button>
      </div>
      <details style={{ marginTop: "1rem" }}>
        <summary><b>Key chart</b></summary>
        <table className="ft-table" style={{ marginTop: ".5rem" }}>
          <tbody>
            {[
              ["a aa/A i ii/I u uu/U e E/ee ai o O/oo au", "அ ஆ இ ஈ உ ஊ எ ஏ ஐ ஒ ஓ ஔ"],
              ["k ng ch/s nj t/d N th/dh n (start)/w", "க ங ச ஞ ட ண த ந"],
              ["p m y r l v zh L R n (inside)", "ப ம ய ர ல வ ழ ள ற ன"],
              ["j S sh h ksh sri", "ஜ ஸ ஷ ஹ க்ஷ ஸ்ரீ"],
              ["ammaa · thamizh · nanRi · pongal", "அம்மா · தமிழ் · நன்றி · பொங்கல்"],
            ].map(([a, b]) => <tr key={a}><td className="ft-mono">{a}</td><td lang="ta">{b}</td></tr>)}
          </tbody>
        </table>
      </details>
    </div>
  );
}

export function TextToSpeech() {
  const [t, setT] = useState("வணக்கம்! Welcome to Ebenezer free tools.");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voice, setVoice] = useState("");
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [state, setState] = useState<"idle" | "speaking" | "paused">("idle");
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;
  useEffect(() => {
    if (!supported) return;
    const load = () => {
      const v = speechSynthesis.getVoices();
      const score = (x: SpeechSynthesisVoice) => (/^ta/.test(x.lang) ? 0 : /-IN$/.test(x.lang) ? 1 : /^en/.test(x.lang) ? 2 : 3);
      v.sort((a, b) => score(a) - score(b) || a.lang.localeCompare(b.lang));
      setVoices(v);
      setVoice((cur) => cur || v.find((x) => /^en-IN/.test(x.lang))?.voiceURI || v[0]?.voiceURI || "");
    };
    load();
    speechSynthesis.addEventListener("voiceschanged", load);
    return () => { speechSynthesis.removeEventListener("voiceschanged", load); speechSynthesis.cancel(); };
  }, [supported]);
  if (!supported) return <p className="ft-err">Your browser does not support speech synthesis. Try Chrome, Edge or Safari.</p>;
  const play = () => {
    if (state === "paused") { speechSynthesis.resume(); setState("speaking"); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    const v = voices.find((x) => x.voiceURI === voice);
    if (v) { u.voice = v; u.lang = v.lang; }
    u.rate = rate; u.pitch = pitch;
    u.onend = () => setState("idle");
    u.onerror = () => setState("idle");
    speechSynthesis.speak(u);
    setState("speaking");
  };
  const hasTamil = voices.some((v) => /^ta/.test(v.lang));
  return (
    <div>
      <label className="ft-field">Text<textarea className="ft-prose" rows={7} value={t} onChange={(e) => setT(e.target.value)} /></label>
      <div className="ft-row" style={{ marginTop: ".6rem" }}>
        <label className="ft-field" style={{ flexBasis: 260 }}>Voice<select value={voice} onChange={(e) => setVoice(e.target.value)}>{voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}</select></label>
        <label className="ft-field">Speed {rate.toFixed(1)}×<input type="range" min={0.5} max={2} step={0.1} value={rate} onChange={(e) => setRate(+e.target.value)} /></label>
        <label className="ft-field">Pitch {pitch.toFixed(1)}<input type="range" min={0} max={2} step={0.1} value={pitch} onChange={(e) => setPitch(+e.target.value)} /></label>
      </div>
      {!hasTamil && voices.length > 0 && <p className="ft-muted">No Tamil voice on this device — see the FAQ to add one.</p>}
      <div className="ft-row" style={{ marginTop: ".6rem" }}>
        <button type="button" className="ft-btn primary" onClick={play} disabled={!t.trim()}>{state === "paused" ? "▶ Resume" : "▶ Play"}</button>
        <button type="button" className="ft-btn" onClick={() => { speechSynthesis.pause(); setState("paused"); }} disabled={state !== "speaking"}>⏸ Pause</button>
        <button type="button" className="ft-btn" onClick={() => { speechSynthesis.cancel(); setState("idle"); }} disabled={state === "idle"}>⏹ Stop</button>
      </div>
    </div>
  );
}
