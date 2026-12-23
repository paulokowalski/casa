import { Box, TextField } from '@mui/material';
import type { Erros, Ficha } from './fichaDoVeiculo';
import { GRADE_DO_FORMULARIO } from './gradeDoFormulario';

interface CamposDaFichaProps {
  ficha: Ficha;
  erros: Erros;
  pedeQuilometragem: boolean;
  aoMudar: (campo: keyof Ficha, valor: string) => void;
}

export function CamposDaFicha({ ficha, erros, pedeQuilometragem, aoMudar }: Readonly<CamposDaFichaProps>) {
  return (
    <>
      <Box sx={GRADE_DO_FORMULARIO}>
        <TextField
          label="Placa"
          value={ficha.placa}
          onChange={(e) => aoMudar('placa', e.target.value.toUpperCase())}
          error={!!erros.placa}
          helperText={erros.placa}
        />
        <TextField
          label="Cor"
          value={ficha.cor}
          onChange={(e) => aoMudar('cor', e.target.value)}
          slotProps={{ htmlInput: { maxLength: 30 } }}
        />
        {pedeQuilometragem && (
          <TextField
            label="Quilometragem"
            value={ficha.quilometragem}
            onChange={(e) => aoMudar('quilometragem', e.target.value)}
            slotProps={{ htmlInput: { inputMode: 'numeric' } }}
            error={!!erros.quilometragem}
            helperText={erros.quilometragem}
          />
        )}
        <TextField
          label="Motor"
          value={ficha.motor}
          onChange={(e) => aoMudar('motor', e.target.value)}
          placeholder="2.0 16V turbo"
          slotProps={{ htmlInput: { maxLength: 60 } }}
        />
        <TextField
          label="Potência (cv)"
          value={ficha.potenciaCv}
          onChange={(e) => aoMudar('potenciaCv', e.target.value)}
          slotProps={{ htmlInput: { inputMode: 'numeric' } }}
          error={!!erros.potenciaCv}
          helperText={erros.potenciaCv}
        />
        <TextField
          label="Câmbio"
          value={ficha.cambio}
          onChange={(e) => aoMudar('cambio', e.target.value)}
          placeholder="Automático"
          slotProps={{ htmlInput: { maxLength: 30 } }}
        />
        <TextField
          label="Consumo cidade (km/l)"
          value={ficha.consumoCidade}
          onChange={(e) => aoMudar('consumoCidade', e.target.value)}
          slotProps={{ htmlInput: { inputMode: 'decimal' } }}
          error={!!erros.consumoCidade}
          helperText={erros.consumoCidade}
        />
        <TextField
          label="Consumo estrada (km/l)"
          value={ficha.consumoEstrada}
          onChange={(e) => aoMudar('consumoEstrada', e.target.value)}
          slotProps={{ htmlInput: { inputMode: 'decimal' } }}
          error={!!erros.consumoEstrada}
          helperText={erros.consumoEstrada}
        />
      </Box>
      <TextField
        label="Observações"
        value={ficha.observacoes}
        onChange={(e) => aoMudar('observacoes', e.target.value)}
        slotProps={{ htmlInput: { maxLength: 500 } }}
        multiline
        minRows={2}
        fullWidth
      />
    </>
  );
}
