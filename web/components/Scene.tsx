// Atmosphère derrière les maquettes : une rue en silhouettes superposées qui se fondent dans le ciel
// (toits lointains, immeubles, puis rez-de-chaussée de commerces et cuisines, avec des groupes froids
// sur les toits et une camionnette d'intervention). Générée au rendu à partir d'une graine : aucune image.
// Approche reprise de la Scene de noyaloyalty.com (même propriétaire). Remplit son parent positionné.

type Mood = "dawn" | "day" | "night";
type Props = { mood?: Mood; seed?: number; light?: number; bare?: boolean; width?: number; className?: string; van?: boolean };

const PAL = {
  dawn: { sky: ["#a9c5e4", "#dde7f2", "#fbe7d8"], glow: "#fff4e6", layers: ["#cdd8e6", "#a3b6cc", "#6d87a6", "#455d7c"], haze: "#f6e6dc", awnings: ["#2c6aa8", "#e9dccb", "#ffffff", "#86b5e8", "#3d4f66"], window: "#ffe3ad", lit: 0.14 },
  day: { sky: ["#bcd3ec", "#e3ecf6", "#f6f1ee"], glow: "#ffffff", layers: ["#d6e0ec", "#b5c5d8", "#8399b4", "#5d7493"], haze: "#eef3f8", awnings: ["#2c6aa8", "#e9dccb", "#ffffff", "#86b5e8", "#3d4f66"], window: "#fff4dc", lit: 0.05 },
  night: { sky: ["#0b111c", "#152238", "#2b4366"], glow: "#86b5e8", layers: ["#22324b", "#19263b", "#111b2b", "#0b121e"], haze: "#2a3d5c", awnings: ["#1f4a77", "#5e5446", "#3b4a5e", "#2c3a4c", "#25466b"], window: "#ffd98c", lit: 0.55 },
} as const;

type Shape = { d: string; fill: string; opacity?: number };
type Layer = { shapes: Shape[]; windows: string[]; awnings: Shape[]; units: string[] };

/** Petit générateur pseudo-aléatoire déterministe (mulberry32). */
function prng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export default function Scene({ mood = "dawn", seed = 7, light = 0.66, bare = false, width = 1600, className = "", van = true }: Props) {
  const W = width, H = 800;
  const pal = PAL[mood];
  const rand = prng(seed);
  const between = (a: number, b: number) => a + (b - a) * rand();
  const f = (n: number) => n.toFixed(1);

  function row(o: { top: [number, number]; width: [number, number]; fill: string; ground: number; shops?: boolean; windows?: boolean; units?: boolean }): Layer {
    const shapes: Shape[] = [], windows: string[] = [], awnings: Shape[] = [], units: string[] = [];
    let x = -between(0, 60);
    while (x < W) {
      const w = between(...o.width), h = between(...o.top), y = o.ground - h, roof = rand();
      let d = `M${f(x)} ${o.ground}V${f(y)}`;
      if (roof < 0.3) {
        const peak = between(18, 42);
        d += `L${f(x + w / 2)} ${f(y - peak)}L${f(x + w)} ${f(y)}`;
      } else if (roof < 0.5) {
        const inset = w * 0.12, hh = between(14, 26);
        d += `L${f(x + inset)} ${f(y - hh)}H${f(x + w - inset)}L${f(x + w)} ${f(y)}`;
      } else {
        if (o.units && rand() < 0.7) {
          // groupe de condensation sur le toit : un caisson et son ventilateur
          const ux = x + between(w * 0.15, w * 0.55), uw = between(26, 40), uh = between(16, 22);
          units.push(`M${f(ux)} ${f(y)}v${f(-uh)}h${f(uw)}v${f(uh)}z`);
        } else if (rand() < 0.5) {
          const cx = x + between(w * 0.2, w * 0.7);
          d += `H${f(cx)}V${f(y - 16)}H${f(cx + 10)}V${f(y)}`;
        }
        d += `H${f(x + w)}`;
      }
      d += `V${o.ground}Z`;
      shapes.push({ d, fill: o.fill });
      if (o.windows) {
        const cols = Math.max(1, Math.floor(w / 34)), gap = w / cols;
        const top = o.shops ? o.ground - 96 : o.ground - 20;
        for (let wy = top - 40; wy > y + 14; wy -= 38)
          for (let c = 0; c < cols; c++) {
            if (rand() > pal.lit) continue;
            windows.push(`M${f(x + c * gap + gap / 2 - 6)} ${f(wy - 18)}h12v18h-12z`);
          }
      }
      if (o.shops && w > 90 && rand() < 0.8) {
        const ax = x + w * 0.1, aw = w * 0.8, ay = o.ground - between(78, 92);
        const color = pal.awnings[Math.floor(rand() * pal.awnings.length)];
        awnings.push({ d: `M${f(ax)} ${f(ay)}h${f(aw)}l12 30h${f(-aw - 24)}z`, fill: color });
        const stripes = Math.floor(aw / 16);
        for (let i = 0; i < stripes; i += 2) {
          const sx = ax + (i * aw) / stripes;
          awnings.push({ d: `M${f(sx)} ${f(ay)}h${f(aw / stripes)}l${f(12 - (24 * (i + 1)) / stripes)} 30h${f(-aw / stripes)}z`, fill: "#ffffff", opacity: mood === "night" ? 0.12 : 0.35 });
        }
        windows.push(`M${f(ax + 6)} ${f(ay + 38)}h${f(aw * 0.55)}v${f(o.ground - ay - 38)}h${f(-(aw * 0.55))}z`);
        windows.push(`M${f(ax + aw * 0.7)} ${f(ay + 38)}h${f(aw * 0.22)}v${f(o.ground - ay - 38)}h${f(-(aw * 0.22))}z`);
      }
      x += w + between(-6, 6);
    }
    return { shapes, windows, awnings, units };
  }

  const ground = H - 36;
  const layers = [
    row({ top: [330, 470], width: [36, 90], fill: pal.layers[0], ground }),
    row({ top: [230, 340], width: [70, 140], fill: pal.layers[1], ground, windows: true, units: true }),
    row({ top: [130, 230], width: [130, 230], fill: pal.layers[2], ground, shops: true, windows: true, units: true }),
  ];
  const clouds = mood === "night" ? [] : Array.from({ length: 7 }, () => ({ x: between(0, W), y: between(40, 300), rx: between(120, 280), ry: between(18, 40) }));
  const treeCount = Math.max(1, Math.round((5 * W) / 1600));
  const trees = Array.from({ length: treeCount }, (_, i) => ({ x: (W / treeCount) * i + between(40, W / treeCount - 40), r: between(34, 52), top: ground - between(110, 150) }));
  const stars = mood === "night" ? Array.from({ length: 70 }, () => ({ x: between(0, W), y: between(0, H * 0.45), r: between(0.6, 1.6), o: between(0.3, 0.9) })) : [];
  const vanX = W * between(0.08, 0.2);
  const id = `sc${seed}${mood}`;
  const sunX = W * light;

  return (
    <svg className={`absolute inset-0 h-full w-full max-w-none ${className}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" aria-hidden focusable="false">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={pal.sky[0]} /><stop offset="0.55" stopColor={pal.sky[1]} /><stop offset="1" stopColor={pal.sky[2]} />
        </linearGradient>
        <radialGradient id={`${id}-glow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={pal.glow} stopOpacity="0.95" /><stop offset="0.25" stopColor={pal.glow} stopOpacity="0.5" /><stop offset="1" stopColor={pal.glow} stopOpacity="0" />
        </radialGradient>
        <filter id={`${id}-blur`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22" /></filter>
        <linearGradient id={`${id}-haze`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={pal.haze} stopOpacity="0" />
          <stop offset="1" stopColor={pal.haze} stopOpacity={bare ? (mood === "night" ? 0.15 : 0.3) : mood === "night" ? 0.35 : 0.75} />
        </linearGradient>
      </defs>
      {!bare && <rect width={W} height={H} fill={`url(#${id}-sky)`} />}
      {!bare && stars.map((st, i) => <circle key={i} cx={f(st.x)} cy={f(st.y)} r={st.r.toFixed(2)} fill="#fff" opacity={st.o.toFixed(2)} />)}
      {!bare && <circle cx={sunX} cy={H * 0.62} r={mood === "night" ? 260 : 520} fill={`url(#${id}-glow)`} />}
      {!bare && (mood === "night" ? <circle cx={sunX} cy={H * 0.2} r="22" fill="#eef4fa" opacity="0.9" /> : <circle cx={sunX} cy={H * 0.6} r="46" fill="#fff8ec" opacity="0.9" />)}
      {!bare && (
        <g filter={`url(#${id}-blur)`} fill="#fff" opacity={mood === "day" ? 0.7 : 0.55}>
          {clouds.map((c, i) => <ellipse key={i} cx={f(c.x)} cy={f(c.y)} rx={f(c.rx)} ry={f(c.ry)} />)}
        </g>
      )}
      {layers.map((layer, i) => (
        <g key={i}>
          {layer.shapes.map((sh, k) => <path key={k} d={sh.d} fill={sh.fill} />)}
          {layer.units.length > 0 && <path d={layer.units.join("")} fill={layer.shapes[0]?.fill} />}
          {layer.windows.length > 0 && <path d={layer.windows.join("")} fill={pal.window} opacity={mood === "night" ? 0.85 : i === 2 ? 0.55 : 0.4} />}
          {layer.awnings.map((a, k) => <path key={k} d={a.d} fill={a.fill} opacity={a.opacity ?? 0.92} />)}
          {i < 2 && <rect y={H * 0.35} width={W} height={H * 0.65} fill={`url(#${id}-haze)`} />}
        </g>
      ))}
      <g fill={pal.layers[3]}>
        {trees.map((tr, i) => (
          <g key={i}>
            <rect x={f(tr.x - 3)} y={f(tr.top)} width="6" height={f(ground - tr.top)} />
            <circle cx={f(tr.x)} cy={f(tr.top)} r={f(tr.r)} />
            <circle cx={f(tr.x - tr.r * 0.7)} cy={f(tr.top + tr.r * 0.35)} r={f(tr.r * 0.7)} />
            <circle cx={f(tr.x + tr.r * 0.7)} cy={f(tr.top + tr.r * 0.3)} r={f(tr.r * 0.75)} />
          </g>
        ))}
        {van && (
          // camionnette d'intervention garée devant les commerces
          <g transform={`translate(${f(vanX)} ${ground - 58})`}>
            <path d="M0 50V14q0-14 14-14h86q8 0 12 7l18 22q4 5 4 11v10z" />
            <circle cx="28" cy="52" r="11" fill={mood === "night" ? "#0b121e" : "#33475f"} /><circle cx="104" cy="52" r="11" fill={mood === "night" ? "#0b121e" : "#33475f"} />
            <path d="M100 8h8l14 18h-22z" fill={pal.window} opacity={mood === "night" ? 0.5 : 0.35} />
            <path d="M14 22h70v6H14z" fill="#2c6aa8" opacity="0.9" />
          </g>
        )}
        <rect y={ground} width={W} height={H - ground} />
      </g>
    </svg>
  );
}
