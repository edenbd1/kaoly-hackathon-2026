"use client";
import { useRef, useState } from "react";

/** Signature au doigt (tactile + souris). Reste dans la page : aucun stockage. */
export default function Signature({ onChange }: { onChange: (png: string | null) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const dessin = useRef(false);
  const [vide, setVide] = useState(true);

  function ctx() {
    const c = ref.current!;
    const r = c.getBoundingClientRect();
    const k = window.devicePixelRatio || 1;
    if (c.width !== Math.round(r.width * k)) { c.width = Math.round(r.width * k); c.height = Math.round(r.height * k); }
    const x = c.getContext("2d")!;
    x.setTransform(k, 0, 0, k, 0, 0); x.lineWidth = 2.4; x.lineCap = "round"; x.lineJoin = "round"; x.strokeStyle = "#1b1813";
    return { x, r };
  }
  function down(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, r } = ctx();
    dessin.current = true;
    x.beginPath(); x.moveTo(e.clientX - r.left, e.clientY - r.top);
  }
  function move(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!dessin.current) return;
    const { x, r } = ctx();
    x.lineTo(e.clientX - r.left, e.clientY - r.top); x.stroke();
    if (vide) setVide(false);
  }
  function up() {
    if (!dessin.current) return;
    dessin.current = false;
    if (!vide) onChange(ref.current!.toDataURL("image/png"));
  }
  function effacer() {
    const c = ref.current!;
    c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
    setVide(true); onChange(null);
  }

  return (
    <div>
      <canvas ref={ref} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        className="h-40 w-full touch-none rounded-sm border-2 border-dashed border-ink/40 bg-white" aria-label="Zone de signature" />
      <div className="mt-1 flex items-center justify-between text-sm text-muted">
        <span>{vide ? "Signez ici avec le doigt" : "Signature enregistrée sur le bon"}</span>
        {!vide && <button onClick={effacer} className="underline">Effacer</button>}
      </div>
    </div>
  );
}
