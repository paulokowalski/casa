import { useState } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { MenuDeAcoes } from '../../components/ui/MenuDeAcoes';
import { StatusPill } from '../../components/ui/StatusPill';
import { detalheDoCuidado } from '../../lib/veiculos/cuidados';
import { veiculosService } from '../../services/veiculos';
import type { Cuidado, SituacaoDoCuidado, Veiculo } from '../../types/veiculos';
import { FeitoDialog } from './FeitoDialog';
import { FormCuidado } from './FormCuidado';
import { useGravacao } from './useGravacao';

type Aberto = { acao: 'novo' } | { acao: 'alterar' | 'feito' | 'excluir'; cuidado: Cuidado };
type AoMudar = (mensagem: string) => void;

function Destaque({ situacao }: Readonly<{ situacao: SituacaoDoCuidado }>) {
  if (situacao === 'VENCIDO') return <StatusPill tone="error">Vencido</StatusPill>;
  return situacao === 'PROXIMO' ? <StatusPill tone="warning">Vence logo</StatusPill> : null;
}

interface LinhaDoCuidadoProps {
  cuidado: Cuidado;
  kmAtual: number | null;
  aoAbrir: (aberto: Aberto) => void;
}

function LinhaDoCuidado({ cuidado, kmAtual, aoAbrir }: Readonly<LinhaDoCuidadoProps>) {
  return (
    <Stack component="li" direction="row" spacing={1} sx={{ alignItems: 'center', py: 0.75 }}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
            {cuidado.titulo}
          </Typography>
          <Destaque situacao={cuidado.situacao} />
        </Stack>
        <Typography variant="body2" color="text.secondary">
          {detalheDoCuidado(cuidado, kmAtual)}
        </Typography>
      </Box>
      <Button
        size="small"
        variant="outlined"
        aria-label={`Marcar ${cuidado.titulo} como feito`}
        onClick={() => aoAbrir({ acao: 'feito', cuidado })}
      >
        Feito
      </Button>
      <MenuDeAcoes
        rotulo={`Ações de ${cuidado.titulo}`}
        acoes={[
          {
            rotulo: 'Alterar',
            icone: <EditOutlinedIcon fontSize="small" />,
            onClick: () => aoAbrir({ acao: 'alterar', cuidado }),
          },
          {
            rotulo: 'Excluir',
            icone: <DeleteOutlineIcon fontSize="small" />,
            onClick: () => aoAbrir({ acao: 'excluir', cuidado }),
            perigo: true,
          },
        ]}
      />
    </Stack>
  );
}

interface ExcluirCuidadoProps {
  carroId: string;
  cuidado: Cuidado;
  onClose: () => void;
  onExcluido: AoMudar;
}

function ExcluirCuidado({ carroId, cuidado, onClose, onExcluido }: Readonly<ExcluirCuidadoProps>) {
  const { ocupado, erro, gravar } = useGravacao(() => onExcluido(`${cuidado.titulo} excluído.`));
  return (
    <ConfirmDialog
      open
      title="Excluir cuidado"
      description={`Excluir "${cuidado.titulo}"? Ele para de avisar e a data em que foi feito é apagada.`}
      confirmLabel="Excluir"
      destructive
      loading={ocupado}
      error={erro}
      onConfirm={() => gravar(veiculosService.removerCuidado(carroId, cuidado.id))}
      onClose={onClose}
    />
  );
}

export function Cuidados({ veiculo, aoMudar }: Readonly<{ veiculo: Veiculo; aoMudar: AoMudar }>) {
  const [aberto, setAberto] = useState<Aberto | null>(null);
  const kmAtual = veiculo.quilometragem?.km ?? null;
  const fechar = () => setAberto(null);
  const concluir = (mensagem: string) => {
    fechar();
    aoMudar(mensagem);
  };

  return (
    <Box component="section" aria-label={`Cuidados de ${veiculo.apelido}`}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography component="h3" variant="subtitle1" sx={{ fontWeight: 600 }}>
          Cuidados
        </Typography>
        <Button size="small" startIcon={<AddIcon />} onClick={() => setAberto({ acao: 'novo' })}>
          Adicionar
        </Button>
      </Stack>
      {veiculo.cuidados.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          Cadastre o IPVA, o licenciamento, o seguro ou a revisão para receber o aviso antes de vencer.
        </Typography>
      ) : (
        <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {veiculo.cuidados.map((c) => (
            <LinhaDoCuidado key={c.id} cuidado={c} kmAtual={kmAtual} aoAbrir={setAberto} />
          ))}
        </Box>
      )}
      {(aberto?.acao === 'novo' || aberto?.acao === 'alterar') && (
        <FormCuidado
          carroId={veiculo.id}
          cuidado={aberto.acao === 'alterar' ? aberto.cuidado : null}
          onClose={fechar}
          onSalvo={concluir}
        />
      )}
      {aberto?.acao === 'feito' && (
        <FeitoDialog
          carroId={veiculo.id}
          cuidado={aberto.cuidado}
          kmAtual={kmAtual}
          onClose={fechar}
          onSalvo={concluir}
        />
      )}
      {aberto?.acao === 'excluir' && (
        <ExcluirCuidado carroId={veiculo.id} cuidado={aberto.cuidado} onClose={fechar} onExcluido={concluir} />
      )}
    </Box>
  );
}
