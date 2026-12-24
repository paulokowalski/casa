import {
  Box,
  Button,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import { Dica } from '../../components/ui/Dica';
import { Grade } from '../../components/ui/Grade';
import {
  combinacoesDoPeriodo,
  descreverCombinacoes,
  incluirData,
  ordenarDiasDaSemana,
  podeIncluirData,
  podeTirarData,
  quantidadesDePassageiros,
  tirarData,
  trocarData,
  type Erros,
  type Form,
  type RitmoDoRobo,
} from './formRota';
import { todayISO } from '../../utils/format';

export type MudarCampoDaRota = <K extends keyof Form>(campo: K, valor: Form[K]) => void;

type PropsDasPartes = Readonly<{ form: Form; mudar: MudarCampoDaRota }>;

const DIAS_DA_SEMANA = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];

const PASSAGEIROS = [
  { campo: 'adultos', rotulo: 'Adultos', ajuda: '12 anos ou mais', minimo: 1 },
  { campo: 'criancas', rotulo: 'Crianças', ajuda: '2 a 11 anos', minimo: 0 },
  { campo: 'bebesColo', rotulo: 'Bebês no colo', ajuda: 'até 2 anos', minimo: 0 },
  { campo: 'bebesAssento', rotulo: 'Bebês c/ assento', ajuda: 'até 2 anos', minimo: 0 },
] as const;

export function DatasFixas({ form, mudar }: PropsDasPartes) {
  const { datas, somenteIda } = form;
  return (
    <Stack spacing={1.5}>
      {datas.map((linha, indice) => (
        <Stack key={indice} direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
          <TextField
            label="Ida"
            type="date"
            value={linha.ida}
            onChange={(e) => mudar('datas', trocarData(datas, indice, 'ida', e.target.value))}
            slotProps={{ inputLabel: { shrink: true } }}
            sx={{ flex: 1 }}
          />
          {!somenteIda && (
            <TextField
              label="Volta"
              type="date"
              value={linha.volta}
              onChange={(e) => mudar('datas', trocarData(datas, indice, 'volta', e.target.value))}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: linha.ida || undefined } }}
              sx={{ flex: 1 }}
            />
          )}
          <Dica title="Tirar estas datas">
            <span>
              <IconButton
                aria-label="Tirar estas datas"
                disabled={!podeTirarData(datas)}
                onClick={() => mudar('datas', tirarData(datas, indice))}
              >
                <DeleteOutlineIcon />
              </IconButton>
            </span>
          </Dica>
        </Stack>
      ))}
      <Box>
        <Button
          size="small"
          startIcon={<AddIcon />}
          onClick={() => mudar('datas', incluirData(datas))}
          disabled={!podeIncluirData(datas)}
        >
          Outras datas
        </Button>
      </Box>
    </Stack>
  );
}

export function PeriodoFlexivel({
  form,
  mudar,
  erros,
  robo,
}: Readonly<{ form: Form; mudar: MudarCampoDaRota; erros: Erros; robo: RitmoDoRobo | null }>) {
  const combinacoes = combinacoesDoPeriodo(form, todayISO());
  return (
    <Stack spacing={2}>
      <Grade colunas={{ xs: 1, sm: 2 }} sx={{ gap: 2 }}>
        <TextField
          label="Ida a partir de"
          type="date"
          value={form.inicio}
          onChange={(e) => mudar('inicio', e.target.value)}
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <TextField
          label="Ida até"
          type="date"
          value={form.fim}
          onChange={(e) => mudar('fim', e.target.value)}
          error={!!erros.fim}
          helperText={erros.fim}
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: form.inicio || undefined } }}
        />
      </Grade>
      <Grade colunas={{ xs: 1, sm: 3 }} sx={{ gap: 2 }}>
        <TextField
          label="Testar ida a cada"
          value={form.passoDias}
          onChange={(e) => mudar('passoDias', e.target.value)}
          slotProps={{ htmlInput: { inputMode: 'numeric' } }}
          error={!!erros.passoDias}
          helperText={erros.passoDias ?? 'dias (1 = todo dia)'}
        />
        {!form.somenteIda && (
          <>
            <TextField
              label="Viagem de (dias)"
              value={form.duracaoMin}
              onChange={(e) => mudar('duracaoMin', e.target.value)}
              error={!!erros.duracaoMin}
              helperText={erros.duracaoMin}
              slotProps={{ htmlInput: { inputMode: 'numeric' } }}
            />
            <TextField
              label="até (dias)"
              value={form.duracaoMax}
              onChange={(e) => mudar('duracaoMax', e.target.value)}
              error={!!erros.duracaoMax}
              helperText={erros.duracaoMax}
              slotProps={{ htmlInput: { inputMode: 'numeric' } }}
            />
          </>
        )}
      </Grade>
      <Box>
        <Typography variant="caption" color="text.secondary">
          Só nestes dias da semana (nenhum = todos)
        </Typography>
        <ToggleButtonGroup
          size="small"
          value={form.diasSemana}
          onChange={(_, dias: number[]) => mudar('diasSemana', ordenarDiasDaSemana(dias))}
          aria-label="Dias da semana"
          sx={{ display: 'flex', flexWrap: 'wrap', mt: 0.5 }}
        >
          {DIAS_DA_SEMANA.map((dia, indice) => (
            <ToggleButton key={dia} value={indice}>
              {dia}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Box>
      {combinacoes !== null && (
        <Typography variant="caption" color="text.secondary">
          {descreverCombinacoes(combinacoes, robo)}
        </Typography>
      )}
    </Stack>
  );
}

export function Passageiros({ form, mudar }: PropsDasPartes) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">
        Passageiros (até 9; o preço buscado é o total de todos)
      </Typography>
      <Grade colunas={{ xs: 2, sm: 4 }} sx={{ gap: 2, mt: 1 }}>
        {PASSAGEIROS.map(({ campo, rotulo, ajuda, minimo }) => (
          <TextField
            key={campo}
            select
            label={rotulo}
            value={form[campo]}
            onChange={(e) => mudar(campo, e.target.value)}
            helperText={ajuda}
          >
            {quantidadesDePassageiros(minimo).map((quantidade) => (
              <MenuItem key={quantidade} value={quantidade}>
                {quantidade}
              </MenuItem>
            ))}
          </TextField>
        ))}
      </Grade>
    </Box>
  );
}
