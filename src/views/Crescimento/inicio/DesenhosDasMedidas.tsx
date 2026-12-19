import { cor } from '../estilo';

export const Melancia = () => (
  <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden>
    <path d="M6 22 a26 26 0 0 0 52 0 z" fill="#34a853" />
    <path d="M10 22 a22 22 0 0 0 44 0 z" fill="#c8f2c0" />
    <path d="M13 22 a19 19 0 0 0 38 0 z" fill="#f472a8" />
    {[
      [24, 30],
      [32, 35],
      [40, 30],
      [28, 40],
      [36, 40],
    ].map(([x, y]) => (
      <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="1.6" ry="2.6" fill={cor.sobrePastel} />
    ))}
  </svg>
);

export const Regua = () => (
  <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden>
    <rect x="22" y="4" width="18" height="56" rx="3" fill={cor.amarelo} />
    {Array.from({ length: 9 }, (_, k) => (
      <line
        key={k}
        x1="22"
        x2={k % 2 ? 29 : 33}
        y1={9 + k * 6}
        y2={9 + k * 6}
        stroke={cor.amareloForte}
        strokeWidth="2"
        strokeLinecap="round"
      />
    ))}
    <path d="M44 14 l14 -5 v10 z" fill="#f472a8" />
  </svg>
);

export const Cabeca = () => (
  <svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden>
    <circle cx="32" cy="36" r="20" fill="#f6d2b8" />
    <ellipse cx="32" cy="26" rx="26" ry="8" fill="none" stroke={cor.lilasForte} strokeWidth="3" strokeDasharray="4 4" />
    <circle cx="25" cy="38" r="2.2" fill={cor.sobrePastel} />
    <circle cx="39" cy="38" r="2.2" fill={cor.sobrePastel} />
    <path d="M27 45 q5 5 10 0" stroke="#7a3b4f" strokeWidth="2.4" fill="none" strokeLinecap="round" />
  </svg>
);
