import { useState } from 'react';
import { Alert, MenuItem, Stack, TextField } from '@mui/material';
import { AcoesDoDialogo } from '../../components/ui/AcoesDoDialogo';
import { Modal } from '../../components/ui/Modal';
import { ROTULO_DO_CUIDADO } from '../../lib/veiculos/cuidados';
import { veiculosService } from '../../services/veiculos';
import type { Cuidado } from '../../types/veiculos';
import { chavesDe, ehChaveDe } from '../../utils/chaves';
import { CamposDaProxima } from './CamposDaProxima';
import {
  camposDoCuidado,
  cuidadoParaApi,
  dicaDaProximaVez,
  podeSalvarCuidado,
  type CamposDoCuidado,
} from './formCuidado';
import { useGravacao } from './useGravacao';

interface FormCuidadoProps {
  carroId: string;
  cuidado: Cuidado | null;
  onClose: () => void;
  onSalvo: (mensagem: string) => void;
}

export function FormCuidado({ carroId, cuidado, onClose, onSalvo }: Readonly<FormCuidadoProps>) {
  const [campos, setCampos] = useState(() => camposDoCuidado(cuidado));
  const { ocupado, erro, gravar } = useGravacao(() => onSalvo(cuidado ? 'Cuidado salvo.' : 'Cuidado adicionado.'));
  const mudar = (mudanca: Partial<CamposDoCuidado>) => setCampos((atuais) => ({ ...atuais, ...mudanca }));

  const salvar = () => {
    const dados = cuidadoParaApi(campos);
    gravar(
      cuidado
        ? veiculosService.alterarCuidado(carroId, cuidado.id, dados)
        : veiculosService.adicionarCuidado(carroId, dados),
    );
  };

  return (
    <Modal
      open
      onClose={ocupado ? () => undefined : onClose}
      title={cuidado ? 'Alterar cuidado' : 'Novo cuidado'}
      maxWidth="xs"
      actions={
        <AcoesDoDialogo onCancelar={onClose} onClick={salvar} disabled={!podeSalvarCuidado(campos)} ocupado={ocupado}>
          {cuidado ? 'Salvar' : 'Adicionar'}
        </AcoesDoDialogo>
      }
    >
      <Stack spacing={2}>
        <TextField
          select
          label="Tipo"
          value={campos.tipo}
          onChange={(e) => ehChaveDe(ROTULO_DO_CUIDADO, e.target.value) && mudar({ tipo: e.target.value })}
          fullWidth
        >
          {chavesDe(ROTULO_DO_CUIDADO).map((tipo) => (
            <MenuItem key={tipo} value={tipo}>
              {ROTULO_DO_CUIDADO[tipo]}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label={campos.tipo === 'OUTRO' ? 'Nome' : 'Nome (opcional)'}
          value={campos.nome}
          onChange={(e) => mudar({ nome: e.target.value })}
          placeholder="Ex.: Troca de óleo"
          slotProps={{ htmlInput: { maxLength: 60 } }}
          fullWidth
        />
        <CamposDaProxima
          tipo={campos.tipo}
          campos={campos}
          kmAtual={null}
          dicaDaData={dicaDaProximaVez(campos)}
          aoMudar={mudar}
        />
        {erro && <Alert severity="error">{erro}</Alert>}
      </Stack>
    </Modal>
  );
}
