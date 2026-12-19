"use client";
import { useRef, useState, useSyncExternalStore } from "react";

/** Lecture à voix haute (en-GB) par le navigateur. Aucun appel serveur, aucune IA. */
/** `audio`: pre-generated natural voice (open-source Chatterbox TTS, generated offline); falls back to the browser voice. */
export default function Ecouter({ texte, label = "🔊 Listen to my day", petit = false, audio }: { texte: string; label?: string; petit?: boolean; audio?: string }) {
  const lecteur = useRef<HTMLAudioElement | null>(null);
  const dispo = useSyncExternalStore(() => () => {}, () => "speechSynthesis" in window, () => true);
  const [parle, setParle] = useState(false);
  function lire() {
    if (audio) {
      if (!lecteur.current) { lecteur.current = new Audio(audio); lecteur.current.onended = () => setParle(false); }
      const a = lecteur.current;
      if (parle) { a.pause(); a.currentTime = 0; setParle(false); return; }
      a.currentTime = 0; void a.play().then(() => setParle(true)).catch(() => setParle(false));
      return;
    }
    const s = window.speechSynthesis;
    if (parle) { s.cancel(); setParle(false); return; }
    s.cancel();
    const u = new SpeechSynthesisUtterance(texte);
    u.lang = "en-GB"; u.rate = 0.95;
    const v = s.getVoices().find((x) => x.lang.startsWith("en"));
    if (v) u.voice = v;
    u.onend = () => setParle(false); u.onerror = () => setParle(false);
    s.speak(u); setParle(true);
  }
  if (!dispo) return petit ? null : <p className="text-sm text-muted">Read-aloud is not available in this browser.</p>;
  return petit ? (
    <button onClick={lire} aria-label={parle ? "Stop reading" : "Listen to this visit"} className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-card text-lg">{parle ? "⏹" : "🔊"}</button>
  ) : (
    <button onClick={lire} className="flex w-full items-center justify-center gap-3 rounded-[20px] bg-accent py-5 text-xl font-bold text-white shadow-[var(--shadow-m)]">{parle ? "⏹ Stop" : label}</button>
  );
}
