import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Box, Button } from '@mui/material';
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
  abaDaUrl,
  comCrianca,
  comCriancasDaFamilia,
  comFamilia,
  criancaEscolhida,
  familiaDaCrianca,
  idadeNoTitulo,
  parametrosDaAba,
  type Aba,
} from './telaDoCrescimento';
import { useCarregar } from './useCarregar';
import { AbasDoCrescimento, ConteudoDaAba } from './AbasDoCrescimento';
import type { Crianca, Indicador } from '../../types/crescimento';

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

  function mudarAba(novaAba: Aba, criancaId = crianca?.id, medida?: Indicador) {
    const p = parametrosDaAba(params, { aba, criancaId: crianca?.id }, { aba: novaAba, criancaId, medida });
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
      mudarAba(aba, c.id);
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

  const ir = (novaAba: Aba, medida?: Indicador) => mudarAba(novaAba, crianca?.id, medida);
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

      <EscolhaDaCrianca criancas={criancas} escolhidaId={crianca?.id} aoEscolher={(id) => mudarAba(aba, id)} />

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
          <AbasDoCrescimento aba={aba} ir={ir} />
          {props && <ConteudoDaAba aba={aba} {...props} />}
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
  ir: (aba: Aba, medida?: Indicador) => void;
}
