import { Alert, Button, Stack, Typography } from '@mui/material';
import { arCondicionadoService } from '../../services/arCondicionado';
import type { ArAparelho } from '../../types/arCondicionado';
import { HORAS_PARA_DESLIGAR, textoDoDesligamento } from './desligamento';
import { useGravacao } from './useGravacao';

interface DesligarSozinhoProps {
  a: ArAparelho;
  aoGravar: () => void;
}

export function DesligarSozinho({ a, aoGravar }: Readonly<DesligarSozinhoProps>) {
  const { gravando, erro, gravar } = useGravacao(aoGravar);
  const programar = (horas: number | null) => gravar(arCondicionadoService.desligarEm(a.aparelho, horas));
  const programado = textoDoDesligamento(a);
  return (
    <Stack spacing={1}>
      {programado && (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            {programado}
          </Typography>
          <Button
            size="small"
            disabled={gravando}
            onClick={() => programar(null)}
            aria-label={`Cancelar o desligamento de ${a.nome}`}
          >
            Cancelar
          </Button>
        </Stack>
      )}
      {a.ligado && (
        <Stack spacing={0.5}>
          <Typography variant="caption">Desligar em</Typography>
          <Stack direction="row" spacing={1} role="group" aria-label="Desligar em">
            {HORAS_PARA_DESLIGAR.map((horas) => (
              <Button
                key={horas}
                size="small"
                variant="outlined"
                disabled={gravando}
                onClick={() => programar(horas)}
                aria-label={`Desligar em ${horas} ${horas === 1 ? 'hora' : 'horas'}`}
                sx={{ flex: 1, minWidth: 0, paddingInline: 1 }}
              >
                {horas} h
              </Button>
            ))}
          </Stack>
        </Stack>
      )}
      {erro && <Alert severity="warning">{erro}</Alert>}
    </Stack>
  );
}
