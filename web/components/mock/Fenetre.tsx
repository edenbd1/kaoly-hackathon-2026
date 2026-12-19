// Fenêtre d'application de bureau, dessinée en CSS (dimensionnée en em : régler font-size pour l'échelle).
export default function Fenetre({ url, children, className = "", style }: { url: string; children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`overflow-hidden rounded-[0.9em] bg-white text-left text-ink ${className}`} style={{ width: "62em", boxShadow: "var(--shadow-l)", ...style }} aria-hidden>
      <div className="flex items-center justify-between border-b border-[#e5e9ee] bg-[#f3f5f8] px-[0.9em] py-[0.55em]">
        <span className="flex gap-[0.4em]"><i className="size-[0.7em] rounded-full bg-[#ff5f57]" /><i className="size-[0.7em] rounded-full bg-[#febc2e]" /><i className="size-[0.7em] rounded-full bg-[#28c840]" /></span>
        <span className="rounded-[0.45em] bg-white px-[2.5em] py-[0.2em] font-mono text-[0.72em] text-muted">{url}</span>
        <span className="invisible flex gap-[0.4em]"><i className="size-[0.7em]" /><i className="size-[0.7em]" /><i className="size-[0.7em]" /></span>
      </div>
      {children}
    </div>
  );
}
