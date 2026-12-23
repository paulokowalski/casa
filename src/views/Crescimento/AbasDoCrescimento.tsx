import { lazy, Suspense } from 'react';
import { LinearProgress, Tab, Tabs } from '@mui/material';
import { ABAS, type Aba } from './telaDoCrescimento';
import type { PropsAba } from '.';

const Inicio = lazy(() => import('./Inicio').then((m) => ({ default: m.Inicio })));
const AlbumTela = lazy(() => import('./Album').then((m) => ({ default: m.AlbumTela })));
const Diario = lazy(() => import('./Diario').then((m) => ({ default: m.Diario })));
const Curvas = lazy(() => import('./Curvas').then((m) => ({ default: m.Curvas })));
const MarcosTela = lazy(() => import('./Marcos').then((m) => ({ default: m.MarcosTela })));
const VacinasTela = lazy(() => import('./Vacinas').then((m) => ({ default: m.VacinasTela })));
const ConsultasTela = lazy(() => import('./Consultas').then((m) => ({ default: m.ConsultasTela })));
const ExamesTela = lazy(() => import('./Exames').then((m) => ({ default: m.ExamesTela })));

export function AbasDoCrescimento({ aba, ir }: Readonly<{ aba: Aba; ir: (aba: Aba) => void }>) {
  return (
    <Tabs value={aba} onChange={(_e, v: Aba) => ir(v)} variant="scrollable" sx={{ mb: 2 }}>
      {ABAS.map((a) => (
        <Tab key={a.id} value={a.id} label={a.rotulo} />
      ))}
    </Tabs>
  );
}

export function ConteudoDaAba({ aba, ...props }: Readonly<PropsAba & { aba: Aba }>) {
  const chave = props.crianca.id;
  return (
    <Suspense fallback={<LinearProgress aria-label="Carregando" />}>
      {aba === 'inicio' && <Inicio key={chave} {...props} />}
      {aba === 'album' && <AlbumTela key={chave} {...props} />}
      {aba === 'diario' && <Diario key={chave} {...props} />}
      {aba === 'curvas' && <Curvas key={chave} {...props} />}
      {aba === 'marcos' && <MarcosTela key={chave} {...props} />}
      {aba === 'vacinas' && <VacinasTela key={chave} {...props} />}
      {aba === 'consultas' && <ConsultasTela key={chave} {...props} />}
      {aba === 'exames' && <ExamesTela key={chave} {...props} />}
    </Suspense>
  );
}
