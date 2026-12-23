import { useState } from 'react';
import { Alert, Stack, Typography } from '@mui/material';
import { AcoesDoDialogo } from '../../components/ui/AcoesDoDialogo';
import { Modal } from '../../components/ui/Modal';
import { veiculosService } from '../../services/veiculos';
import type { Cuidado } from '../../types/veiculos';
import { todayISO } from '../../utils/format';
import { CamposDaProxima } from './CamposDaProxima';
import {
  erroDaProximaData,
  erroDaProximaKm,
  proximaDataSugerida,
  proximaVezParaApi,
  venceTambemPorKm,
  type CamposDaProximaVez,
} from './formCuidado';
import { useGravacao } from './useGravacao';

interface FeitoDialogProps {
  carroId: string;
  cuidado: Cuidado;
  kmAtual: number | null;
  onClose: () => void;
  onSalvo: (mensagem: string) => void;
}

export function FeitoDialog({ carroId, cuidado, kmAtual, onClose, onSalvo }: Readonly<FeitoDialogProps>) {
  const hoje = todayISO();
  const [campos, setCampos] = useState<CamposDaProximaVez>(() => ({
    proximaData: proximaDataSugerida(cuidado, hoje),
    proximaKm: '',
  }));
  const { ocupado, erro, gravar } = useGravacao(() => onSalvo(`${cuidado.titulo} marcado como feito.`));
  const erroDaData = erroDaProximaData(campos.proximaData, hoje);
  const erroDaKm = venceTambemPorKm(cuidado.tipo) ? erroDaProximaKm(campos.proximaKm, kmAtual) : null;

  const salvar = () =>
    gravar(veiculosService.marcarCuidadoFeito(carroId, cuidado.id, proximaVezParaApi(cuidado.tipo, campos)));

  return (
    <Modal
      open
      onClose={ocupado ? () => undefined : onClose}
      title={`${cuidado.titulo}: feito`}
      maxWidth="xs"
      actions={
        <AcoesDoDialogo onCancelar={onClose} onClick={salvar} disabled={!!erroDaData || !!erroDaKm} ocupado={ocupado}>
          Marcar como feito
        </AcoesDoDialogo>
      }
    >
      <Stack spacing={2}>
        <Typography variant="body2" color="text.secondary">
          Fica registrado com a data de hoje. Confira quando vence de novo, ou deixe vazio se não tiver próxima vez.
        </Typography>
        <CamposDaProxima
          tipo={cuidado.tipo}
          campos={campos}
          kmAtual={kmAtual}
          erroDaData={erroDaData}
          aoMudar={(mudanca) => setCampos((atuais) => ({ ...atuais, ...mudanca }))}
        />
        {erro && <Alert severity="error">{erro}</Alert>}
      </Stack>
    </Modal>
  );
}
