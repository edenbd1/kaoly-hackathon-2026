// iPhone dessiné en CSS (18em de large : régler font-size pour l'échelle). Écran d'appli clair.
export default function Telephone({ heure = "7:42", children, className = "", style }: { heure?: string; children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div
      className={`relative text-left text-[#111] ${className}`}
      style={{
        width: "18em", aspectRatio: "9 / 19.3", padding: "0.5em", borderRadius: "3em", lineHeight: 1.3,
        background: "linear-gradient(145deg, #3b3a4a, #121119 40%, #23222c)",
        boxShadow: "inset 0 0 0 0.12em #4d4c5c, inset 0 0 0 0.35em #0b0b10, 0 0 0 0.5px rgb(0 0 0 / 0.4), 0 3em 5em -2em rgb(16 24 40 / 0.55), 0 1em 2em -1em rgb(16 24 40 / 0.35)",
        ...style,
      }}
      aria-hidden
    >
      <div className="relative flex h-full flex-col overflow-hidden bg-[#f2f2f7]" style={{ borderRadius: "2.55em" }}>
        <div className="relative z-10 flex h-[2.9em] flex-none items-center justify-between pl-[1.9em] pr-[1.6em] text-[0.8em] font-semibold">
          <span>{heure}</span>
          <span className="absolute left-1/2 top-[0.55em] h-[1.95em] w-[6.6em] -translate-x-1/2 rounded-full bg-black" />
          <span className="flex items-center gap-[0.35em]">
            <svg viewBox="0 0 18 12" style={{ height: "0.75em", width: "auto" }}><path d="M1 11h2V8H1zm4 0h2V6H5zm4 0h2V3H9zm4 0h2V0h-2z" fill="currentColor" /></svg>
            <svg viewBox="0 0 26 12" style={{ height: "0.75em", width: "auto" }}><rect x="0.5" y="0.5" width="22" height="11" rx="3.2" fill="none" stroke="currentColor" opacity="0.45" /><rect x="2" y="2" width="17" height="8" rx="2" fill="currentColor" /></svg>
          </span>
        </div>
        <div className="relative min-h-0 flex-1">{children}</div>
        <span className="absolute bottom-[0.5em] left-1/2 h-[0.3em] w-[7em] -translate-x-1/2 rounded-full bg-black/80" />
      </div>
    </div>
  );
}
