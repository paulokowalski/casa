import { TextField } from '@mui/material';
import type { TipoDeCuidado } from '../../types/veiculos';
import { erroDaProximaKm, venceTambemPorKm, type CamposDaProximaVez } from './formCuidado';

interface CamposDaProximaProps {
  tipo: TipoDeCuidado;
  campos: CamposDaProximaVez;
  kmAtual: number | null;
  erroDaData?: string | null;
  dicaDaData?: string | null;
  aoMudar: (mudanca: Partial<CamposDaProximaVez>) => void;
}

export function CamposDaProxima({
  tipo,
  campos,
  kmAtual,
  erroDaData,
  dicaDaData,
  aoMudar,
}: Readonly<CamposDaProximaProps>) {
  const erroDaKm = erroDaProximaKm(campos.proximaKm, kmAtual);
  return (
    <>
      <TextField
        label="Próxima data"
        type="date"
        value={campos.proximaData}
        onChange={(e) => aoMudar({ proximaData: e.target.value })}
        slotProps={{ inputLabel: { shrink: true } }}
        error={!!erroDaData}
        helperText={erroDaData ?? dicaDaData}
        fullWidth
      />
      {venceTambemPorKm(tipo) && (
        <TextField
          label="Próxima quilometragem"
          value={campos.proximaKm}
          onChange={(e) => aoMudar({ proximaKm: e.target.value })}
          slotProps={{ htmlInput: { inputMode: 'numeric' } }}
          error={!!erroDaKm}
          helperText={erroDaKm ?? 'Avisa pelo que vier primeiro: data ou quilometragem.'}
          fullWidth
        />
      )}
    </>
  );
}
