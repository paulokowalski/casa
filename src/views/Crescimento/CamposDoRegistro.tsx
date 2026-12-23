import { Alert, Box, Stack, TextField, ToggleButton, ToggleButtonGroup } from '@mui/material';
import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded';
import MonitorWeightOutlinedIcon from '@mui/icons-material/MonitorWeightOutlined';
import MedicalServicesOutlinedIcon from '@mui/icons-material/MedicalServicesOutlined';
import { AVISO_NUMERO } from './formato';
import type { AvisosDasMedidas, CampoDeMedida, CamposInvalidos, FormDoRegistro } from './registroDialog';
import type { TipoRegistro } from '../../types/crescimento';
import { Grade } from '../../components/ui/Grade';

export type MudarCampoDoRegistro = <K extends keyof FormDoRegistro>(campo: K, valor: FormDoRegistro[K]) => void;

const TIPOS: { valor: TipoRegistro; rotulo: string; icone: React.ReactNode }[] = [
  { valor: 'MOMENTO', rotulo: 'Momento', icone: <FavoriteBorderRoundedIcon fontSize="small" /> },
  { valor: 'PESAGEM', rotulo: 'Pesagem', icone: <MonitorWeightOutlinedIcon fontSize="small" /> },
  { valor: 'CONSULTA', rotulo: 'Consulta', icone: <MedicalServicesOutlinedIcon fontSize="small" /> },
];

const MEDIDAS: { campo: CampoDeMedida; rotulo: string }[] = [
  { campo: 'peso', rotulo: 'Peso (kg)' },
  { campo: 'comprimento', rotulo: 'Altura (cm)' },
  { campo: 'perimetro', rotulo: 'Cabeça (cm)' },
];

export function MedidasDoRegistro({
  form,
  mudar,
  invalidos,
  avisos,
  focarNoPeso,
}: Readonly<{
  form: FormDoRegistro;
  mudar: MudarCampoDoRegistro;
  invalidos: CamposInvalidos;
  avisos: AvisosDasMedidas;
  focarNoPeso: boolean;
}>) {
  const avisosDasMedidas = MEDIDAS.flatMap(({ campo }) => {
    const aviso = invalidos[campo] ? null : avisos[campo];
    return aviso ? [{ campo, aviso }] : [];
  });
  return (
    <Stack spacing={1}>
      <Grade colunas={3} sx={{ gap: 1 }}>
        {MEDIDAS.map(({ campo, rotulo }) => (
          <TextField
            key={campo}
            label={rotulo}
            value={form[campo]}
            onChange={(e) => mudar(campo, e.target.value)}
            error={invalidos[campo]}
            helperText={invalidos[campo] ? AVISO_NUMERO : undefined}
            slotProps={{ htmlInput: { inputMode: 'decimal' } }}
            autoFocus={campo === 'peso' && focarNoPeso}
          />
        ))}
      </Grade>
      {avisosDasMedidas.map(({ campo, aviso }) => (
        <Alert key={campo} severity="warning" sx={{ borderRadius: 3 }}>
          {aviso}
        </Alert>
      ))}
    </Stack>
  );
}

export function CamposDaConsulta({ form, mudar }: Readonly<{ form: FormDoRegistro; mudar: MudarCampoDoRegistro }>) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '2fr 1fr' }, gap: 1 }}>
      <TextField
        label="Profissional ou local"
        value={form.profissional}
        onChange={(e) => mudar('profissional', e.target.value)}
        slotProps={{ htmlInput: { maxLength: 80 } }}
      />
      <TextField
        label="Retorno"
        type="date"
        value={form.retorno}
        onChange={(e) => mudar('retorno', e.target.value)}
        slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: form.data } }}
      />
    </Box>
  );
}

export function EscolhaDoTipo({ tipo, mudar }: Readonly<{ tipo: TipoRegistro; mudar: MudarCampoDoRegistro }>) {
  return (
    <ToggleButtonGroup
      exclusive
      fullWidth
      size="small"
      value={tipo}
      onChange={(_e, novo: TipoRegistro | null) => novo && mudar('tipo', novo)}
      aria-label="Tipo de registro"
    >
      {TIPOS.map((t) => (
        <ToggleButton key={t.valor} value={t.valor} sx={{ gap: 0.75 }}>
          {t.icone}
          {t.rotulo}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
