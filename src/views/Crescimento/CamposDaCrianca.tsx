import { FormControlLabel, Radio, RadioGroup, TextField, Typography } from '@mui/material';
import { Grade } from '../../components/ui/Grade';
import { AVISO_NUMERO, hojeISO } from './formato';
import { medidasInvalidas, sexoDe, type FormDaCrianca, type MedidaDoNascimento } from './fichaDaCrianca';

export type MudarCampoDaCrianca = <K extends keyof FormDaCrianca>(campo: K, valor: FormDaCrianca[K]) => void;

const MEDIDAS: { campo: MedidaDoNascimento; rotulo: string; ajuda?: string }[] = [
  { campo: 'semanas', rotulo: 'Semanas de gestação', ajuda: 'Abaixo de 37: idade corrigida' },
  { campo: 'peso', rotulo: 'Peso ao nascer (kg)' },
  { campo: 'comprimento', rotulo: 'Comprimento (cm)' },
  { campo: 'perimetro', rotulo: 'Perímetro cefálico (cm)' },
];

export function CamposDaCrianca({ form, mudar }: Readonly<{ form: FormDaCrianca; mudar: MudarCampoDaCrianca }>) {
  const invalido = medidasInvalidas(form);
  return (
    <>
      <Grade colunas={2} sx={{ gap: 1, alignItems: 'center' }}>
        <TextField
          label="Nascimento"
          type="date"
          value={form.nascimento}
          onChange={(e) => mudar('nascimento', e.target.value)}
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: hojeISO() } }}
        />
        <RadioGroup row value={form.sexo} onChange={(e) => mudar('sexo', sexoDe(e.target.value))} aria-label="Sexo">
          <FormControlLabel value="F" control={<Radio />} label="Menina" />
          <FormControlLabel value="M" control={<Radio />} label="Menino" />
        </RadioGroup>
      </Grade>
      <Typography variant="body2" color="text.secondary">
        O sexo escolhe a curva da OMS. Dados do nascimento (opcionais) entram nas curvas como primeiro ponto.
      </Typography>
      <Grade colunas={2} sx={{ gap: 1 }}>
        {MEDIDAS.map(({ campo, rotulo, ajuda }) => (
          <TextField
            key={campo}
            label={rotulo}
            value={form[campo]}
            onChange={(e) => mudar(campo, e.target.value)}
            error={invalido[campo]}
            helperText={invalido[campo] ? AVISO_NUMERO : ajuda}
            slotProps={{ htmlInput: { inputMode: 'decimal' } }}
          />
        ))}
      </Grade>
    </>
  );
}
