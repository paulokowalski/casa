import { useCallback, useEffect, useRef, useState } from 'react';
import { Box, Button, Chip, Stack, Typography } from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import { BotaoComEspera } from '../../components/ui/BotaoComEspera';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Carregando } from '../../components/ui/Carregando';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { useToast } from '../../contexts/ToastContext';
import { crescimentoApi } from '../../services/crescimento';
import { Visualizador } from './Visualizador';
import { dataLonga } from './formato';
import { RegistroDialog } from './RegistroDialog';
import { ItemDoDiario, TituloDoMes } from './ItemDoDiario';
import {
  FILTROS,
  agruparPorMesDeVida,
  chaveDoItem,
  consultaDoFiltro,
  legendaDaFoto,
  textoSemItens,
  tipoInicialDoFiltro,
  type Filtro,
} from './diario';
import type { Foto, ItemLinhaDoTempo, Medicao, Registro } from '../../types/crescimento';
import type { PropsAba } from '.';
import { mensagemDoErro } from '../../utils/erros';

const TAMANHO = 20;

export function Diario({ crianca, versao, alterou }: Readonly<PropsAba>) {
  const { notify } = useToast();
  const [filtro, setFiltro] = useState<Filtro>('TUDO');
  const [itens, setItens] = useState<ItemLinhaDoTempo[]>([]);
  const [pagina, setPagina] = useState(0);
  const [temMais, setTemMais] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [editando, setEditando] = useState<Registro | null | 'novo'>(null);
  const [apagar, setApagar] = useState<Medicao | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [vendo, setVendo] = useState<{ fotos: Foto[]; i: number; legenda: string } | null>(null);

  // só a chamada mais recente vale: troca de filtro (ou recarga) com uma busca em andamento descarta a antiga
  const seq = useRef(0);
  const carregar = useCallback(
    (p: number) => {
      const minha = ++seq.current;
      setCarregando(true);
      crescimentoApi
        .linhaDoTempo(crianca.id, {
          pagina: p,
          tamanho: TAMANHO,
          ...consultaDoFiltro(filtro),
        })
        .then((l) => {
          if (minha !== seq.current) return;
          setItens((atual) => (p === 0 ? l.itens : [...atual, ...l.itens]));
          setPagina(p);
          setTemMais(l.temMais);
          setErro(null);
        })
        .catch((e: unknown) => {
          if (minha === seq.current) setErro(mensagemDoErro(e));
        })
        .finally(() => {
          if (minha === seq.current) setCarregando(false);
        });
    },
    [crianca.id, filtro],
  );

  useEffect(() => carregar(0), [carregar, versao]);

  async function excluirMedicao() {
    if (!apagar) return;
    setOcupado(true);
    try {
      await crescimentoApi.excluirMedicao(crianca.id, apagar.id);
      setApagar(null);
      notify('Medição excluída');
      alterou();
    } catch (e) {
      notify(mensagemDoErro(e, 'Não foi possível excluir a medição.'), 'error');
    } finally {
      setOcupado(false);
    }
  }

  const grupos = agruparPorMesDeVida(itens);

  return (
    <Box>
      <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', mb: 2 }}>
        <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap', flex: { xs: '1 1 100%', sm: 1 } }}>
          {FILTROS.map((f) => (
            <Chip
              key={f.id}
              label={f.rotulo}
              onClick={() => {
                if (f.id === filtro) return;
                setItens([]);
                setTemMais(false);
                setFiltro(f.id);
              }}
              color={filtro === f.id ? 'primary' : 'default'}
              variant={filtro === f.id ? 'filled' : 'outlined'}
            />
          ))}
        </Stack>
        {crianca.podeEditar && (
          <Button
            variant="contained"
            startIcon={<AddRoundedIcon />}
            onClick={() => setEditando('novo')}
            sx={{ order: { xs: -1, sm: 0 } }}
          >
            Registrar
          </Button>
        )}
      </Stack>
      {erro && itens.length === 0 ? (
        <AvisoErro mensagem={erro} tentar={() => carregar(0)} />
      ) : carregando && itens.length === 0 ? (
        <Carregando />
      ) : itens.length === 0 ? (
        <Typography color="text.secondary" sx={{ textAlign: 'center', py: 5 }}>
          {textoSemItens(filtro)}
        </Typography>
      ) : (
        <Box sx={{ maxWidth: 760 }}>
          {grupos.map((g) => (
            <Box key={`${g.mes}-${g.itens[0].data}`} sx={{ mb: 2.5 }}>
              <TituloDoMes grupo={g} />
              <Stack spacing={1.25}>
                {g.itens.map((it) => (
                  <ItemDoDiario
                    key={chaveDoItem(it)}
                    item={it}
                    podeEditar={crianca.podeEditar}
                    editar={setEditando}
                    excluirMedicao={setApagar}
                    verFotos={(fotos, i, r) => setVendo({ fotos, i, legenda: legendaDaFoto(r) })}
                  />
                ))}
              </Stack>
            </Box>
          ))}
          {temMais && (
            <Box sx={{ textAlign: 'center' }}>
              <BotaoComEspera variant="text" onClick={() => carregar(pagina + 1)} ocupado={carregando}>
                Ver mais antigos
              </BotaoComEspera>
            </Box>
          )}
        </Box>
      )}
      <RegistroDialog
        crianca={crianca}
        aberto={editando !== null}
        registro={editando === 'novo' ? null : editando}
        tipoInicial={tipoInicialDoFiltro(filtro)}
        onFechar={() => setEditando(null)}
        onSalvo={() => {
          setEditando(null);
          alterou();
        }}
      />
      <ConfirmDialog
        open={apagar !== null}
        title="Excluir medição?"
        description={apagar ? `A medição de ${dataLonga(apagar.data)} sai das curvas.` : ''}
        confirmLabel="Excluir"
        destructive
        loading={ocupado}
        onConfirm={excluirMedicao}
        onClose={() => setApagar(null)}
      />
      <Visualizador
        fotos={vendo?.fotos ?? []}
        inicio={vendo?.i ?? 0}
        aberto={vendo !== null}
        onFechar={() => setVendo(null)}
        legenda={vendo && <Typography variant="body2">{vendo.legenda}</Typography>}
      />
    </Box>
  );
}
