import { useState } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { SectionCard } from '../../components/ui/SectionCard';
import { useAvisosDoSistema } from '../../contexts/AvisosContext';
import { useToast } from '../../contexts/ToastContext';
import type { Pendencia } from '../../lib/financas/pendencias';
import { marcarPendencia } from '../../services/pendencias';
import { palette, tones } from '../../styles/tokens';
import type { Competencia } from '../../types/contas';
import { mensagemDoErro } from '../../utils/erros';
import { formatCurrency } from '../../utils/format';
import {
  agruparPorMes,
  marcarTodas,
  perguntaDeMarcarTodas,
  resultadoDaMarcacao,
  resumoDosAtrasados,
  type GrupoDeAtrasados,
} from './atrasados';
import { vencimentoCurto } from './contas';

const ALTURA_DE_TOQUE = 44;

interface ItemAtrasadoProps {
  item: Pendencia;
  salvando: boolean;
  aoMarcar: (p: Pendencia) => void;
}

function ItemAtrasado({ item, salvando, aoMarcar }: Readonly<ItemAtrasadoProps>) {
  const vencimento = vencimentoCurto(item.vencimento);
  return (
    <Stack
      component="li"
      direction="row"
      spacing={1}
      useFlexGap
      sx={{ alignItems: 'center', flexWrap: 'wrap', py: 0.5, borderTop: `1px solid ${palette.gray[200]}` }}
    >
      <Box sx={{ flex: '1 1 160px', minWidth: 0 }}>
        <Typography sx={{ fontWeight: 600 }}>{item.descricao}</Typography>
        <Typography variant="body2" color="text.secondary">
          {item.pessoas && `${item.pessoas} · `}
          {item.semVencimento ? `Sem vencimento: contado o fim do mês (${vencimento})` : `Venceu em ${vencimento}`}
        </Typography>
      </Box>
      <Typography sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{formatCurrency(item.valor)}</Typography>
      <Button
        size="small"
        aria-label={`Marcar ${item.descricao} de ${vencimento} como paga`}
        disabled={salvando}
        onClick={() => aoMarcar(item)}
        sx={{ ml: 'auto', minHeight: ALTURA_DE_TOQUE }}
      >
        Marcar como paga
      </Button>
    </Stack>
  );
}

interface MesComAtrasosProps {
  grupo: GrupoDeAtrasados;
  salvando: boolean;
  aoMarcar: (p: Pendencia) => void;
  aoVerMes: (competencia: Competencia) => void;
}

function MesComAtrasos({ grupo, salvando, aoMarcar, aoVerMes }: Readonly<MesComAtrasosProps>) {
  return (
    <Box>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography component="h3" sx={{ fontWeight: 600 }}>
          {grupo.titulo}
        </Typography>
        <Button
          size="small"
          color="inherit"
          aria-label={`Ver mês de ${grupo.titulo}`}
          onClick={() => aoVerMes(grupo.competencia)}
          sx={{ minHeight: ALTURA_DE_TOQUE }}
        >
          Ver mês
        </Button>
      </Stack>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {grupo.itens.map((item) => (
          <ItemAtrasado key={item.chave} item={item} salvando={salvando} aoMarcar={aoMarcar} />
        ))}
      </Box>
    </Box>
  );
}

interface FaixaDeAtrasadosProps {
  atrasadas: Pendencia[];
  erro: string | null;
  aoVerMes: (competencia: Competencia) => void;
}

export function FaixaDeAtrasados({ atrasadas, erro, aoVerMes }: Readonly<FaixaDeAtrasadosProps>) {
  const { notify } = useToast();
  const { pagamentoMudou, recarregarFinancas } = useAvisosDoSistema();
  const [aberta, setAberta] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const marcarUma = async (p: Pendencia) => {
    setSalvando(true);
    try {
      await marcarPendencia(p, true);
      notify(`${p.descricao} marcada como paga.`);
      pagamentoMudou();
    } catch (e) {
      notify(mensagemDoErro(e, 'Erro ao marcar como paga.'), 'error');
    } finally {
      setSalvando(false);
    }
  };

  const confirmarTodas = async () => {
    setSalvando(true);
    const resultado = await marcarTodas(atrasadas, marcarPendencia);
    setSalvando(false);
    setConfirmando(false);
    notify(resultadoDaMarcacao(resultado), resultado.falharam > 0 ? 'error' : 'success');
    pagamentoMudou();
  };

  return (
    <>
      {erro && <AvisoErro mensagem={erro} tentar={recarregarFinancas} />}
      {atrasadas.length > 0 && (
        <SectionCard
          aria-label="Contas atrasadas"
          title={resumoDosAtrasados(atrasadas)}
          action={
            <Button
              color="inherit"
              aria-expanded={aberta}
              onClick={() => setAberta((estava) => !estava)}
              sx={{ minHeight: ALTURA_DE_TOQUE }}
            >
              {aberta ? 'Esconder' : 'Ver'}
            </Button>
          }
          padding={aberta ? 'default' : 'flush'}
          sx={{ border: `1px solid ${tones.error.border}`, flexShrink: 0 }}
        >
          {aberta && (
            <Stack spacing={2}>
              {agruparPorMes(atrasadas).map((grupo) => (
                <MesComAtrasos
                  key={grupo.competencia}
                  grupo={grupo}
                  salvando={salvando}
                  aoMarcar={marcarUma}
                  aoVerMes={aoVerMes}
                />
              ))}
              {atrasadas.length > 1 && (
                <Button
                  variant="outlined"
                  disabled={salvando}
                  onClick={() => setConfirmando(true)}
                  sx={{ alignSelf: 'flex-start', minHeight: ALTURA_DE_TOQUE }}
                >
                  Marcar todas como pagas
                </Button>
              )}
            </Stack>
          )}
        </SectionCard>
      )}
      <ConfirmDialog
        open={confirmando}
        title="Marcar todas como pagas"
        description={perguntaDeMarcarTodas(atrasadas)}
        confirmLabel="Marcar todas"
        loading={salvando}
        onConfirm={confirmarTodas}
        onClose={() => setConfirmando(false)}
      />
    </>
  );
}
