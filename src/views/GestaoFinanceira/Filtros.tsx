import { useEffect, useState } from 'react';
import { InputAdornment, TextField } from '@mui/material';
import { Dica } from '../../components/ui/Dica';
import { FilterBar } from '../../components/ui/FilterBar';
import { SetasDeMes } from '../../components/ui/SetasDeMes';
import { useGestaoFinanceira } from '../../contexts/GestaoFinanceiraContext';
import { useToast } from '../../contexts/ToastContext';
import { useAuth } from '../../contexts/AuthContext';
import { limitesDosAnos } from '../../lib/financas/mesVizinho';
import { CASA } from '../../lib/financas/pessoasDaVisao';
import { decidirValorDoMes } from '../../lib/financas/valorDoMes';
import { MONTHS_PT, capitalize, maskCurrencyInput, toCurrencyInput } from '../../utils/format';
import { mensagemDoErro } from '../../utils/erros';

const MESES = MONTHS_PT.map((m, i) => ({ value: String(i + 1), label: capitalize(m) }));
const AJUDA_ABAIXO_DO_CAMPO = {
  '& .MuiFormHelperText-root': { position: { xs: 'static', sm: 'absolute' }, bottom: -18, m: 0 },
};

function RendaDaPessoa() {
  const f = useGestaoFinanceira();
  const { notify } = useToast();
  const [rendaTexto, setRendaTexto] = useState('');

  useEffect(() => setRendaTexto(f.renda ? toCurrencyInput(f.renda) : ''), [f.renda]);

  const confirmarRenda = async () => {
    const decisao = decidirValorDoMes(rendaTexto, {
      valor: f.renda,
      herdado: f.rendaHerdada,
      doCadastro: f.rendaDoCadastro,
    });
    if (decisao.tipo === 'nada') return;
    if (decisao.tipo === 'manterCadastro') {
      setRendaTexto(f.renda ? toCurrencyInput(f.renda) : '');
      notify('Este mês já usa a renda do cadastro. Para mudar a base, edite a pessoa.', 'info');
      return;
    }
    const novo = decisao.valor;
    try {
      const r = await f.salvarRenda(novo);
      if (novo) notify('Renda do mês salva.');
      else notify(r?.doCadastro ? 'Renda do mês removida: voltou a valer a do cadastro.' : 'Renda removida.');
    } catch (e) {
      notify(mensagemDoErro(e, 'Erro ao salvar a renda.'), 'error');
    }
  };

  return (
    <Dica title="Sua renda líquida no mês. Vem do cadastro da pessoa; se mudar aqui, vale para este mês e os seguintes. Apagar volta a usar a do cadastro.">
      <TextField
        size="small"
        label="Renda líquida do mês"
        value={rendaTexto}
        placeholder="Informar"
        helperText={f.rendaDoCadastro ? 'Do cadastro' : f.rendaHerdada ? 'Mesma do mês anterior' : undefined}
        onChange={(e) => setRendaTexto(maskCurrencyInput(e.target.value.replace('-', '')))}
        onBlur={confirmarRenda}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            void confirmarRenda();
          }
        }}
        slotProps={{
          htmlInput: { inputMode: 'decimal' },
          input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> },
        }}
        fullWidth
        sx={AJUDA_ABAIXO_DO_CAMPO}
      />
    </Dica>
  );
}

function RendaDaCasa() {
  const { renda } = useGestaoFinanceira();
  return (
    <TextField
      size="small"
      label="Renda da casa"
      value={renda ? toCurrencyInput(renda) : ''}
      placeholder="Não informada"
      helperText="Soma de todos"
      slotProps={{
        htmlInput: { readOnly: true },
        inputLabel: { shrink: true },
        input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> },
      }}
      fullWidth
      sx={AJUDA_ABAIXO_DO_CAMPO}
    />
  );
}

export function Filtros() {
  const f = useGestaoFinanceira();
  const { isAdmin } = useAuth();
  const { primeiro, ultimo } = limitesDosAnos({ ano: f.ano, mes: f.mes }, f.anos);

  return (
    <FilterBar
      fields={[
        {
          id: 'gf-ano',
          label: 'Ano',
          value: String(f.ano),
          options: f.anos.map((a) => ({ value: String(a), label: String(a) })),
          onChange: (v) => f.irParaMes({ ano: Number(v), mes: f.mes }),
        },
        {
          id: 'gf-mes',
          label: 'Mês',
          value: String(f.mes),
          options: MESES,
          onChange: (v) => f.irParaMes({ ano: f.ano, mes: Number(v) }),
        },
        {
          id: 'gf-pessoa',
          label: 'Pessoa',
          value: f.casa ? CASA : String(f.pessoa?.id ?? ''),
          options: [
            ...(f.temVisaoDaCasa ? [{ value: CASA, label: 'Casa (todos)' }] : []),
            ...f.pessoas.map((p) => ({ value: String(p.id), label: p.nome })),
          ],
          onChange: (v) => f.setPessoaId(v === CASA ? CASA : Number(v)),
          disabled: !isAdmin,
        },
      ]}
    >
      <SetasDeMes aoAndar={f.andarMes} semAnterior={primeiro} semProximo={ultimo} />
      {f.casa ? <RendaDaCasa /> : <RendaDaPessoa />}
    </FilterBar>
  );
}
