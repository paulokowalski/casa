import { Box } from '@mui/material';
import { corDoAssunto, palette, tinta } from '../../styles/tokens';

export type Humor = 'feliz' | 'comemorando' | 'pensando' | 'preocupado' | 'dormindo';

const CORPO: Record<Humor, string> = {
  feliz: 'casa-flutua 3.2s ease-in-out infinite',
  comemorando: 'casa-pulo .8s ease-in-out infinite',
  pensando: 'casa-flutua 1.8s ease-in-out infinite',
  preocupado: 'casa-treme .5s ease-in-out infinite',
  dormindo: 'casa-respira 4.5s ease-in-out infinite',
};

// O mascote é sempre roxo, nos dois modos.
const TINTA = tinta;
const PAREDE = '#b8a4ff';
const PES = '#8f7fe0';
const TELHADO = corDoAssunto.casa;

function Olhos({ humor }: Readonly<{ humor: Humor }>) {
  if (humor === 'comemorando')
    return (
      <path
        d="M38 72 Q45 62 52 72 M68 72 Q75 62 82 72"
        stroke={TINTA}
        strokeWidth={3.5}
        strokeLinecap="round"
        fill="none"
      />
    );
  if (humor === 'dormindo')
    return (
      <path
        d="M38 74 Q45 79 52 74 M68 74 Q75 79 82 74"
        stroke={TINTA}
        strokeWidth={3}
        strokeLinecap="round"
        fill="none"
      />
    );
  const y = humor === 'pensando' ? 61 : 64;
  const altura = humor === 'pensando' ? 12 : 16;
  return (
    <g className="tijolo-olhos">
      <rect x={38} y={y} width={14} height={altura} rx={5} fill={TINTA} />
      <rect x={68} y={y} width={14} height={altura} rx={5} fill={TINTA} />
      <circle cx={48} cy={y + 4} r={2.2} fill={palette.white} />
      <circle cx={78} cy={y + 4} r={2.2} fill={palette.white} />
    </g>
  );
}

const BOCA: Record<Humor, { d: string; fill: string }> = {
  feliz: { d: 'M50 88 Q60 97 70 88', fill: 'none' },
  comemorando: { d: 'M48 86 Q60 102 72 86 Z', fill: palette.error[600] },
  pensando: { d: 'M54 92 h12', fill: 'none' },
  preocupado: { d: 'M50 92 Q55 88 60 92 Q65 96 70 92', fill: 'none' },
  dormindo: { d: 'M57 92a3 3 0 1 0 6 0a3 3 0 1 0 -6 0', fill: TINTA },
};

function Fumaca({ humor }: Readonly<{ humor: Humor }>) {
  if (humor === 'dormindo')
    return (
      <text className="tijolo-fumaca" x={92} y={18} fontSize={16} fontWeight={800} fill={palette.gray[500]}>
        z
      </text>
    );
  const atrasos = humor === 'pensando' ? [0, 0.6, 1.2] : [0];
  const ritmo = humor === 'pensando' ? 1.8 : 3.2;
  return (
    <>
      {atrasos.map((a) => (
        <circle
          key={a}
          className="tijolo-fumaca"
          cx={84}
          cy={18}
          r={5}
          fill={palette.gray[600]}
          style={{ animationDelay: `${a}s`, animationDuration: `${ritmo}s` }}
        />
      ))}
    </>
  );
}

const CONFETE = [
  { x: 6, y: 30, c: corDoAssunto.familia },
  { x: 106, y: 26, c: corDoAssunto.financas },
  { x: 18, y: 8, c: corDoAssunto.admin },
  { x: 98, y: 4, c: corDoAssunto.familia },
  { x: 2, y: 70, c: corDoAssunto.financas },
  { x: 110, y: 66, c: corDoAssunto.admin },
];

interface TijoloProps {
  humor?: Humor;
  tamanho?: number;
  decorativo?: boolean;
}

export function Tijolo({ humor = 'feliz', tamanho = 96, decorativo }: Readonly<TijoloProps>) {
  const boca = BOCA[humor];
  return (
    <Box
      component="svg"
      viewBox="0 0 120 124"
      width={tamanho}
      height={(tamanho * 124) / 120}
      role={decorativo ? undefined : 'img'}
      aria-hidden={decorativo ? true : undefined}
      aria-label={decorativo ? undefined : `Tijolo, o mascote da casa, ${humor}`}
      sx={{
        flexShrink: 0,
        overflow: 'visible',
        '& .tijolo-corpo': { transformBox: 'fill-box', transformOrigin: '50% 100%', animation: CORPO[humor] },
        '& .tijolo-olhos': {
          transformBox: 'fill-box',
          transformOrigin: 'center',
          animation: 'casa-pisca 4s ease-in-out infinite',
        },
        '& .tijolo-fumaca': {
          transformBox: 'fill-box',
          transformOrigin: 'center',
          animation: 'casa-fumaca 2.4s ease-out infinite',
          opacity: 0,
        },
      }}
    >
      <ellipse cx={60} cy={117} rx={28} ry={5} fill={TINTA} opacity={0.35} />
      <g className="tijolo-corpo">
        <Fumaca humor={humor} />
        <rect x={78} y={22} width={12} height={22} rx={3} fill={palette.gray[400]} />
        <path d="M14 52 L60 14 L106 52 Q108 57 102 58 L18 58 Q12 57 14 52 Z" fill={TELHADO} />
        <rect x={22} y={50} width={76} height={56} rx={14} fill={PAREDE} />
        {humor === 'preocupado' && (
          <path d="M36 58 L52 62 M84 58 L68 62" stroke={TINTA} strokeWidth={3} strokeLinecap="round" />
        )}
        <Olhos humor={humor} />
        <ellipse cx={33} cy={86} rx={5} ry={3} fill={corDoAssunto.financas} opacity={0.55} />
        <ellipse cx={87} cy={86} rx={5} ry={3} fill={corDoAssunto.financas} opacity={0.55} />
        <path d={boca.d} stroke={TINTA} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill={boca.fill} />
        {humor === 'preocupado' && <path d="M100 60 Q105 68 100 72 Q95 68 100 60z" fill={palette.info[500]} />}
        <ellipse cx={42} cy={108} rx={9} ry={4} fill={PES} />
        <ellipse cx={78} cy={108} rx={9} ry={4} fill={PES} />
      </g>
      {humor === 'comemorando' &&
        CONFETE.map((p) => <rect key={`${p.x}-${p.y}`} x={p.x} y={p.y} width={6} height={6} rx={1.5} fill={p.c} />)}
    </Box>
  );
}
