import React, { useId, useMemo } from 'react';

/**
 * Capa de pasta de portfólio: papel preto amassado, borda rasgada com fibra clara,
 * estrelas brancas/rosas e o nome da categoria em rosa.
 * É um SVG, então escala sem perder qualidade e mantém a proporção em qualquer tela.
 * Se a pasta tiver uma capa enviada pelo painel (coverImage), a imagem substitui o desenho.
 */

const W = 240;
const H = 372;

const hash = (text: string) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const mulberry32 = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

type Pt = [number, number];
const f = (n: number) => n.toFixed(1);
const toPath = (pts: Pt[]) => `M${pts.map((p) => `${f(p[0])},${f(p[1])}`).join('L')}Z`;

/** Contorno do papel rasgado + a "borda branca" de fibra que aparece por trás. */
function buildShape(rng: () => number) {
  const m = 12;
  const L = m + 3, R = W - m - 8, T = m + 6, B = H - m - 8;
  const pts: Pt[] = [];
  const rim: Pt[] = [];

  const edge = (x0: number, y0: number, x1: number, y1: number, nx: number, ny: number, amp: number, step: number, rimT: number) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(3, Math.round(len / step));
    for (let i = 0; i < n; i++) {
      const t = (i + (rng() - 0.5) * 0.5) / n;
      const spike = rng() < 0.18 ? 2.2 : 1;
      const d = (rng() - 0.5) * 2 * amp * spike;
      const x = x0 + (x1 - x0) * Math.min(Math.max(t, 0), 1) + nx * d;
      const y = y0 + (y1 - y0) * Math.min(Math.max(t, 0), 1) + ny * d;
      const r = rimT * (0.35 + rng() * 1.1);
      pts.push([x, y]);
      rim.push([x + nx * r, y + ny * r]);
    }
  };

  edge(L, T, R, T, 0, -1, 1.1, 14, 1.2); // topo (quase reto)
  edge(R, T, R, B, 1, 0, 3.4, 5.5, 5.5); // direita (rasgo forte)
  edge(R, B, L, B, 0, 1, 2.8, 6, 4.2); // base (rasgo)
  edge(L, B, L, T, -1, 0, 1.5, 12, 1.4); // esquerda (quase reta)

  // rasgo no canto superior esquerdo, como na referência
  pts[0] = [L + 8, T + 5];
  pts[1] = [L + 3, T - 1];
  return { path: toPath(pts), rim: toPath(rim) };
}

/** Estrela de 4 pontas "brilho". */
const sparkle = (cx: number, cy: number, r: number, pinch = 0.1) => {
  const k = r * pinch;
  return (
    `M${f(cx)},${f(cy - r)}Q${f(cx + k)},${f(cy - k)} ${f(cx + r)},${f(cy)}` +
    `Q${f(cx + k)},${f(cy + k)} ${f(cx)},${f(cy + r)}` +
    `Q${f(cx - k)},${f(cy + k)} ${f(cx - r)},${f(cy)}` +
    `Q${f(cx - k)},${f(cy - k)} ${f(cx)},${f(cy - r)}Z`
  );
};

/** Divide o nome em linhas equilibradas (ex.: DESENHOS / E / PINTURAS). */
export function splitTitle(name: string): string[] {
  const words = name.trim().toUpperCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const joined = words.join(' ');
  if (joined.length <= 11 || words.length === 1) return [joined];

  let best: string[] = [joined];
  let bestMax = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const max = Math.max(a.length, b.length);
    if (max < bestMax) { bestMax = max; best = [a, b]; }
  }
  if (words.length >= 3 && bestMax > 9) {
    return words.length <= 4 ? words : [...words.slice(0, 3), words.slice(3).join(' ')];
  }
  return best;
}

const KNOWN_VARIANT: Record<string, number> = {
  'identidade-visual': 0,
  'projetos-graficos': 1,
  interfaces: 2,
  'desenhos-e-pinturas': 3,
};

interface FolderCoverProps {
  name: string;
  /** Usado para fixar o desenho de cada pasta (sempre igual para o mesmo endereço). */
  slug?: string;
  /** Capa enviada pelo painel. Vazio = capa padrão desenhada. */
  coverImage?: string;
  className?: string;
}

export const FolderCover: React.FC<FolderCoverProps> = ({ name, slug = '', coverImage, className = '' }) => {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const seedKey = slug || name;
  const variant = KNOWN_VARIANT[slug] ?? hash(seedKey) % 4;

  const art = useMemo(() => {
    const seed = hash(seedKey + '|v3');
    const rng = mulberry32(seed);
    const shape = buildShape(rng);

    // vincos: linhas claras com sombra ao lado, cruzando o papel
    const creases: Array<{ d: string; w: number; o: number }> = [];
    for (let i = 0; i < 8; i++) {
      const horizontal = rng() < 0.55;
      const a: Pt = horizontal ? [10, 30 + rng() * (H - 60)] : [20 + rng() * (W - 40), 10];
      const b: Pt = horizontal ? [W - 10, 30 + rng() * (H - 60)] : [20 + rng() * (W - 40), H - 10];
      const mid = 3 + Math.floor(rng() * 3);
      const pts: Pt[] = [a];
      for (let k = 1; k <= mid; k++) {
        const t = k / (mid + 1);
        pts.push([a[0] + (b[0] - a[0]) * t + (rng() - 0.5) * 26, a[1] + (b[1] - a[1]) * t + (rng() - 0.5) * 26]);
      }
      pts.push(b);
      creases.push({ d: 'M' + pts.map((p) => `${f(p[0])},${f(p[1])}`).join('L'), w: 0.5 + rng() * 0.8, o: 0.12 + rng() * 0.2 });
    }

    const j = (n: number) => (rng() - 0.5) * n;
    const stars = {
      small: [W * 0.2 + j(10), H * 0.16 + j(8)] as Pt,
      pink: [W * 0.79 + j(10), H * 0.255 + j(8)] as Pt,
      big: [W * 0.26 + j(12), H * 0.75 + j(8)] as Pt,
      tiny: [W * 0.84 + j(8), H * 0.8 + j(10)] as Pt,
      tinyPink: [W * 0.62 + j(10), H * 0.9 + j(4)] as Pt,
    };
    return { shape, creases, stars, seed: (seed % 997) + 1 };
  }, [seedKey]);

  const lines = useMemo(() => splitTitle(name), [name]);
  const longest = Math.max(...lines.map((l) => l.length), 1);
  const fontSize = Math.max(15, Math.min(33, 182 / (longest * 0.7)));
  const lineHeight = fontSize * 1.08;
  const tilt = [-4, -5, -3, -4][variant];
  const cy = H * 0.5 - ((lines.length - 1) * lineHeight) / 2 + fontSize * 0.33;

  if (coverImage) {
    return (
      <span className={`folder-cover folder-cover--image ${className}`}>
        <img src={coverImage} alt="" loading="lazy" decoding="async" />
      </span>
    );
  }

  const id = (n: string) => `${n}${uid}`;

  return (
    <span className={`folder-cover ${className}`}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Capa da pasta ${name}`} preserveAspectRatio="xMidYMid meet">
        <defs>
          <filter id={id('tex')} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.016 0.024" numOctaves="4" seed={art.seed} result="n" />
            <feDiffuseLighting in="n" surfaceScale="9" diffuseConstant="1.1" lightingColor="#ffffff" result="lit">
              <feDistantLight azimuth="235" elevation="48" />
            </feDiffuseLighting>
            <feColorMatrix in="lit" type="matrix" values=".15 0 0 0 -.045  0 .15 0 0 -.045  0 0 .15 0 -.045  0 0 0 0 1" result="litDim" />
            <feTurbulence type="fractalNoise" baseFrequency="1.15" numOctaves="2" seed={art.seed + 5} result="grain" />
            <feColorMatrix in="grain" type="saturate" values="0" result="grainGray" />
            <feComponentTransfer in="grainGray" result="grainSoft">
              <feFuncA type="linear" slope="0" intercept=".09" />
            </feComponentTransfer>
            <feBlend in="litDim" in2="SourceGraphic" mode="screen" result="m1" />
            <feBlend in="grainSoft" in2="m1" mode="screen" />
          </filter>
          <filter id={id('rough')} x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed={art.seed + 9} result="r" />
            <feDisplacementMap in="SourceGraphic" in2="r" scale="3.2" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <filter id={id('rough2')} x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="2" seed={art.seed + 2} result="r" />
            <feDisplacementMap in="SourceGraphic" in2="r" scale="1.6" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <linearGradient id={id('rimg')} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#e4e2dc" />
            <stop offset="1" stopColor="#a9a7a1" />
          </linearGradient>
          <clipPath id={id('clip')}>
            <path d={art.shape.path} />
          </clipPath>
        </defs>

        {/* fibra clara do papel rasgado (aparece nas bordas direita/base) */}
        <path d={art.shape.rim} fill={`url(#${id('rimg')})`} filter={`url(#${id('rough')})`} />

        {/* papel preto amassado */}
        <g filter={`url(#${id('rough2')})`}>
          <g clipPath={`url(#${id('clip')})`}>
            <rect x="0" y="0" width={W} height={H} fill="#101011" filter={`url(#${id('tex')})`} />
            <g fill="none" strokeLinecap="round" strokeLinejoin="round">
              {art.creases.map((c, i) => (
                <React.Fragment key={i}>
                  <path d={c.d} stroke="#000" strokeOpacity={0.55} strokeWidth={c.w} transform="translate(1.1 1.1)" />
                  <path d={c.d} stroke="#fff" strokeOpacity={c.o} strokeWidth={c.w * 0.8} />
                </React.Fragment>
              ))}
            </g>
            <path d={art.shape.path} fill="none" stroke="#fff" strokeOpacity={0.1} strokeWidth="1.4" />
          </g>
        </g>

        {/* estrelas */}
        <path d={sparkle(art.stars.small[0], art.stars.small[1], 7, 0.12)} fill="#fff" />
        <path d={sparkle(art.stars.pink[0], art.stars.pink[1], 10, 0.12)} fill="#ec83aa" />
        <path d={sparkle(art.stars.big[0], art.stars.big[1], 20, 0.1)} fill="#fff" />
        <path d={sparkle(art.stars.tiny[0], art.stars.tiny[1], 5, 0.14)} fill="#fff" opacity={variant % 2 ? 0.9 : 0.6} />
        <path d={sparkle(art.stars.tinyPink[0], art.stars.tinyPink[1], 4.5, 0.14)} fill="#ec83aa" opacity={0.85} />

        {/* título */}
        <g transform={`rotate(${tilt} ${W / 2} ${H / 2})`}>
          <text className="folder-cover__title" textAnchor="middle" fontSize={fontSize} fill="#ec83aa" stroke="#ec83aa" strokeWidth={fontSize * 0.03} strokeLinejoin="round">
            {lines.map((line, i) => (
              <tspan key={i} x={W / 2 - 3} y={cy + i * lineHeight}>{line}</tspan>
            ))}
          </text>
        </g>
      </svg>
    </span>
  );
};

export default FolderCover;
