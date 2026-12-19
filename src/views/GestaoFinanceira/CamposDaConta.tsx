import { FormControl, InputAdornment, InputLabel, MenuItem, Select, TextField } from '@mui/material';
import { Grade } from '../../components/ui/Grade';
import type { Pessoa } from '../../contexts/PessoaContext';
import type { Item } from '../../types/financas';
import { maskCurrencyInput } from '../../utils/format';
import type { FormConta, MudarCampo } from './formConta';

type CamposProps = Readonly<{ form: FormConta; mudar: MudarCampo }>;

export function CategoriaEPessoa({
  form: f,
  mudar,
  categorias,
  pessoas,
}: Readonly<{ form: FormConta; mudar: MudarCampo; categorias: Item[]; pessoas: Pessoa[] }>) {
  return (
    <Grade colunas={{ xs: 1, sm: 2 }} sx={{ gap: 2 }}>
      <FormControl fullWidth>
        <InputLabel id="conta-categoria">Categoria</InputLabel>
        <Select
          labelId="conta-categoria"
          label="Categoria"
          value={f.categoriaId}
          onChange={(e) => mudar('categoriaId', String(e.target.value))}
        >
          <MenuItem value="">
            <em>Sem categoria</em>
          </MenuItem>
          {categorias.map((c) => (
            <MenuItem key={c.codigo} value={c.codigo}>
              {c.descricao}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <FormControl fullWidth>
        <InputLabel id="conta-pessoa">Pessoa</InputLabel>
        <Select
          labelId="conta-pessoa"
          label="Pessoa"
          value={f.pessoaId}
          onChange={(e) => mudar('pessoaId', String(e.target.value))}
        >
          {pessoas.map((p) => (
            <MenuItem key={p.id} value={String(p.id)}>
              {p.nome}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Grade>
  );
}

export function ValorEVencimento({ form: f, mudar }: CamposProps) {
  return (
    <Grade colunas={{ xs: 2, sm: 3 }} sx={{ gap: 2 }}>
      <TextField
        label={f.tipo === 'PARCELADA' ? 'Valor da parcela' : 'Valor'}
        value={f.valor}
        onChange={(e) => mudar('valor', maskCurrencyInput(e.target.value.replace('-', '')))}
        slotProps={{
          input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> },
          htmlInput: { inputMode: 'decimal' },
        }}
        required
      />
      <TextField
        label="Dia do vencimento"
        type="number"
        value={f.dia}
        onChange={(e) => mudar('dia', e.target.value)}
        slotProps={{ htmlInput: { min: 1, max: 31 } }}
        required
      />
      <TextField
        label={f.tipo === 'UNICA' ? 'Mês' : 'Primeiro mês'}
        type="month"
        value={f.inicio}
        onChange={(e) => mudar('inicio', e.target.value)}
        slotProps={{ inputLabel: { shrink: true } }}
        required
        sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}
      />
    </Grade>
  );
}

export function FimDaRecorrente({ form: f, mudar }: CamposProps) {
  return (
    <TextField
      label="Último mês (opcional)"
      type="month"
      value={f.fim}
      onChange={(e) => mudar('fim', e.target.value)}
      slotProps={{ inputLabel: { shrink: true } }}
      helperText="Deixe vazio se não tem data para acabar."
    />
  );
}
