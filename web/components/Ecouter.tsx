"use client";
import { useState, useSyncExternalStore } from "react";

/** Lecture à voix haute (fr-FR) par le navigateur. Aucun appel serveur, aucune IA. */
export default function Ecouter({ texte, label = "🔊 Écouter ma journée", petit = false }: { texte: string; label?: string; petit?: boolean }) {
  const dispo = useSyncExternalStore(() => () => {}, () => "speechSynthesis" in window, () => true);
  const [parle, setParle] = useState(false);
  function lire() {
    const s = window.speechSynthesis;
    if (parle) { s.cancel(); setParle(false); return; }
    s.cancel();
    const u = new SpeechSynthesisUtterance(texte);
    u.lang = "fr-FR"; u.rate = 0.95;
    const v = s.getVoices().find((x) => x.lang.startsWith("fr"));
    if (v) u.voice = v;
    u.onend = () => setParle(false); u.onerror = () => setParle(false);
    s.speak(u); setParle(true);
  }
  if (!dispo) return petit ? null : <p className="text-sm text-muted">Lecture à voix haute indisponible sur ce navigateur.</p>;
  return petit ? (
    <button onClick={lire} aria-label={parle ? "Arrêter la lecture" : "Écouter cette visite"} className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-card text-lg">{parle ? "⏹" : "🔊"}</button>
  ) : (
    <button onClick={lire} className="flex w-full items-center justify-center gap-3 rounded-[20px] bg-accent py-5 text-xl font-bold text-white shadow-[var(--shadow-m)]">{parle ? "⏹ Arrêter" : label}</button>
  );
}
