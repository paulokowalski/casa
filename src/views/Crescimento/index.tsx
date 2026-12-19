import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Box, Button, LinearProgress, Tab, Tabs } from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import { crescimentoApi } from '../../services/crescimento';
import { AvatarCrianca } from './componentes';
import { Carregando } from '../../components/ui/Carregando';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { EmptyState } from '../../components/ui/EmptyState';
import { PageHeader } from '../../components/ui/PageHeader';
import { BoasVindas } from './BoasVindas';
import { CriancaDialog } from './CriancaDialog';
import { FamiliaDialog } from './FamiliaDialog';
import { EscolhaDaCrianca, MenuDaCrianca } from './PartesDoCrescimento';
import { carregarTudo as carregarComApi } from './carregar';
import {
  ABAS,
  abaDaUrl,
  comCrianca,
  comCriancasDaFamilia,
  comFamilia,
  criancaEscolhida,
  familiaDaCrianca,
  idadeNoTitulo,
  type Aba,
} from './telaDoCrescimento';
import { useCarregar } from './useCarregar';
import type { Crianca } from '../../types/crescimento';

const Inicio = lazy(() => import('./Inicio').then((m) => ({ default: m.Inicio })));
const AlbumTela = lazy(() => import('./Album').then((m) => ({ default: m.AlbumTela })));
const Diario = lazy(() => import('./Diario').then((m) => ({ default: m.Diario })));
const Curvas = lazy(() => import('./Curvas').then((m) => ({ default: m.Curvas })));
const MarcosTela = lazy(() => import('./Marcos').then((m) => ({ default: m.MarcosTela })));
const VacinasTela = lazy(() => import('./Vacinas').then((m) => ({ default: m.VacinasTela })));
const ExamesTela = lazy(() => import('./Exames').then((m) => ({ default: m.ExamesTela })));

const ULTIMA = 'crescimento.ultimaCrianca';

function lerUltima(): string | null {
  try {
    return localStorage.getItem(ULTIMA);
  } catch {
    return null;
  }
}

const carregarTudo = () => carregarComApi(crescimentoApi);

export function CrescimentoView() {
  const [params, setParams] = useSearchParams();
  const { dados, erro, carregando, recarregar, setDados } = useCarregar(carregarTudo);
  const [versao, setVersao] = useState(0);
  const [editarCrianca, setEditarCrianca] = useState<Crianca | null | 'nova'>(null);
  const [familiaAberta, setFamiliaAberta] = useState(false);

  const criancas = useMemo(() => dados?.criancas ?? [], [dados]);
  const crianca = criancaEscolhida(criancas, params.get('c') ?? lerUltima());
  const familia = familiaDaCrianca(dados?.familias ?? [], crianca);
  const aba = abaDaUrl(params.get('aba'));

  useEffect(() => {
    if (!crianca) return;
    try {
      localStorage.setItem(ULTIMA, crianca.id);
    } catch {
      /* sem armazenamento: só não lembra */
    }
  }, [crianca]);

  function ir(novaAba: Aba, criancaId = crianca?.id) {
    const p = new URLSearchParams(params);
    if (criancaId) p.set('c', criancaId);
    p.set('aba', novaAba);
    setParams(p, { replace: novaAba === aba });
    window.scrollTo({ top: 0 });
  }

  /** Depois de qualquer alteração: recarrega os dados da criança (foto, idade) e a aba. */
  function alterou() {
    setVersao((v) => v + 1);
    if (crianca)
      crescimentoApi
        .criancas(crianca.familiaId)
        .then((lista) => setDados((d) => comCriancasDaFamilia(d, crianca.familiaId, lista)))
        .catch(() => undefined);
  }

  function aoSalvarCrianca(c: Crianca | null) {
    setEditarCrianca(null);
    if (c) {
      setDados((d) => comCrianca(d, c));
      ir(aba, c.id);
      setVersao((v) => v + 1);
      return;
    }
    const p = new URLSearchParams(params);
    p.delete('c');
    setParams(p, { replace: true });
    recarregar();
  }

  if (carregando && !dados) return <Carregando />;
  if (erro && !dados) return <AvisoErro mensagem={erro} tentar={recarregar} />;
  if (!dados) return null;
  if (dados.familias.length === 0)
    return (
      <BoasVindas
        onCriada={(f) => {
          setDados({ familias: [f], criancas: [] });
          setEditarCrianca('nova');
        }}
      />
    );

  const responsavel = familia?.meuPapel === 'RESPONSAVEL';
  const props = crianca ? { crianca, versao, alterou, ir } : null;

  return (
    <Box>
      <Box sx={{ mb: 1.5 }}>
        <PageHeader
          inicio={crianca && <AvatarCrianca crianca={crianca} tamanho={56} />}
          title={crianca ? crianca.nome : 'Crescimento'}
          subtitle={crianca && idadeNoTitulo(crianca)}
          actions={
            <MenuDaCrianca
              crianca={crianca}
              responsavel={responsavel}
              temFamilia={familia !== null}
              aoEditar={setEditarCrianca}
              aoCadastrar={() => setEditarCrianca('nova')}
              aoAbrirFamilia={() => setFamiliaAberta(true)}
            />
          }
        />
      </Box>

      <EscolhaDaCrianca criancas={criancas} escolhidaId={crianca?.id} aoEscolher={(id) => ir(aba, id)} />

      {!crianca ? (
        <EmptyState
          message="Nenhuma criança cadastrada ainda."
          action={
            responsavel && (
              <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => setEditarCrianca('nova')}>
                Cadastrar criança
              </Button>
            )
          }
        />
      ) : (
        <>
          <Tabs
            value={aba}
            onChange={(_e, v: Aba) => ir(v)}
            variant="scrollable"
            sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}
          >
            {ABAS.map((a) => (
              <Tab key={a.id} value={a.id} label={a.rotulo} />
            ))}
          </Tabs>
          <Suspense fallback={<LinearProgress aria-label="Carregando" />}>
            {props && aba === 'inicio' && <Inicio key={crianca.id} {...props} />}
            {props && aba === 'album' && <AlbumTela key={crianca.id} {...props} />}
            {props && aba === 'diario' && <Diario key={crianca.id} {...props} />}
            {props && aba === 'curvas' && <Curvas key={crianca.id} {...props} />}
            {props && aba === 'marcos' && <MarcosTela key={crianca.id} {...props} />}
            {props && aba === 'vacinas' && <VacinasTela key={crianca.id} {...props} />}
            {props && aba === 'exames' && <ExamesTela key={crianca.id} {...props} />}
          </Suspense>
        </>
      )}

      {familia && (
        <CriancaDialog
          familiaId={familia.id}
          aberto={editarCrianca !== null}
          crianca={editarCrianca === 'nova' ? null : editarCrianca}
          onFechar={() => setEditarCrianca(null)}
          onSalvo={aoSalvarCrianca}
        />
      )}
      {familia && (
        <FamiliaDialog
          familia={familia}
          aberto={familiaAberta}
          onFechar={() => setFamiliaAberta(false)}
          onAlterada={(f) => (f ? setDados((d) => comFamilia(d, f)) : recarregar())}
        />
      )}
    </Box>
  );
}

export interface PropsAba {
  crianca: Crianca;
  /** Muda depois de cada alteração: as abas recarregam. */
  versao: number;
  alterou: () => void;
  ir: (aba: Aba) => void;
}
