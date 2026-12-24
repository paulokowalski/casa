import { useEffect, useState } from 'react';
import { Alert, AlertTitle, Stack } from '@mui/material';
import { geracaoSolarService } from '../../services/geracaoSolar';
import { alertaUrgente } from '../../lib/avisos/solar';
import { mensagemDoErro } from '../../utils/erros';
import type { SaudeSolar } from '../../types/geracaoSolar';
import { textoDaSituacao } from './saude';

type Estado = { saude: SaudeSolar } | { erro: string } | null;

export function FaixaDaSaude() {
  const [estado, setEstado] = useState<Estado>(null);

  useEffect(() => {
    let ativo = true;
    geracaoSolarService
      .saude()
      .then((saude) => ativo && setEstado({ saude }))
      .catch((e: unknown) => ativo && setEstado({ erro: mensagemDoErro(e, 'Não foi possível conferir o sistema.') }));
    return () => {
      ativo = false;
    };
  }, []);

  if (!estado) return null;
  if ('erro' in estado)
    return (
      <Alert severity="info" role="status" aria-label="Situação do sistema solar">
        {estado.erro}
      </Alert>
    );
  const { saude } = estado;
  if (saude.alertas.length === 0)
    return (
      <Alert severity="success" role="status" aria-label="Situação do sistema solar">
        {textoDaSituacao(saude, new Date())}
      </Alert>
    );
  return (
    <Stack spacing={1} role="region" aria-label="Situação do sistema solar">
      {saude.alertas.map((a) => (
        <Alert key={a.tipo} severity={alertaUrgente(a.tipo) ? 'error' : 'warning'}>
          <AlertTitle>{a.titulo}</AlertTitle>
          {a.detalhe}
        </Alert>
      ))}
    </Stack>
  );
}
