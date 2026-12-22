import { useEffect, useRef, useState } from 'react';
import { InputAdornment, TextField } from '@mui/material';
import { Dica } from '../../../components/ui/Dica';
import { FilterBar } from '../../../components/ui/FilterBar';
import { SetasDeMes } from '../../../components/ui/SetasDeMes';
import { useGestaoCartao } from '../../../contexts/GestaoCartaoContext';
import { useAuth } from '../../../contexts/AuthContext';
import { useToast } from '../../../contexts/ToastContext';
import { TODOS } from '../../../services/financas';
import type { Item } from '../../../types/financas';
import { opcoesDeMes } from '../../../lib/financas/opcoesDeMes';
import { decidirValorDoMes } from '../../../lib/financas/valorDoMes';
import { maskCurrencyInput, toCurrencyInput } from '../../../utils/format';
import { mensagemDoErro } from '../../../utils/erros';

const opcoes = (itens: Item[]) => itens.map((i) => ({ value: i.codigo, label: i.descricao }));

const ULTIMA_PARCELA = [
  { value: TODOS, label: 'Todas' },
  { value: 'SIM', label: 'Só as que terminam no mês' },
  { value: 'NAO', label: 'Sem as que terminam no mês' },
];

export function Filtro() {
  const f = useGestaoCartao();
  const { isAdmin } = useAuth();
  const { notify } = useToast();
  const [orcamentoTexto, setOrcamentoTexto] = useState(f.orcamento ? toCurrencyInput(f.orcamento) : '');

  useEffect(() => setOrcamentoTexto(f.orcamento ? toCurrencyInput(f.orcamento) : ''), [f.orcamento]);

  const salvando = useRef(false);

  const confirmarOrcamento = async () => {
    if (!f.orcamentoDisponivel || salvando.current) return;
    const decisao = decidirValorDoMes(orcamentoTexto, {
      valor: f.orcamento,
      herdado: f.orcamentoHerdado,
      doCadastro: f.orcamentoDoCadastro,
    });
    if (decisao.tipo === 'nada') return;
    if (decisao.tipo === 'manterCadastro') {
      setOrcamentoTexto(f.orcamento ? toCurrencyInput(f.orcamento) : '');
      notify('Este mês já usa o orçamento do cadastro. Para mudar a base, edite a pessoa.', 'info');
      return;
    }
    const novo = decisao.valor;
    salvando.current = true;
    try {
      const r = await f.salvarOrcamento(novo);
      if (novo) notify('Orçamento do mês salvo.');
      else notify(r?.doCadastro ? 'Orçamento do mês removido: voltou a valer o do cadastro.' : 'Orçamento removido.');
    } catch (e) {
      notify(mensagemDoErro(e, 'Erro ao salvar o orçamento.'), 'error');
    } finally {
      salvando.current = false;
    }
  };

  return (
    <FilterBar
      loading={f.loading || f.carregando}
      fields={[
        {
          id: 'cartao-ano',
          label: 'Ano',
          value: f.selecionados.ano,
          options: opcoes(f.anos),
          onChange: f.selecionarAno,
        },
        {
          id: 'cartao-mes',
          label: 'Mês',
          value: f.selecionados.mes,
          options: opcoesDeMes(f.meses),
          onChange: f.selecionarMes,
        },
        {
          id: 'cartao-pessoa',
          label: 'Pessoa',
          value: f.selecionados.pessoa,
          options: opcoes(f.pessoas),
          onChange: f.selecionarPessoa,
          disabled: !isAdmin,
        },
        {
          id: 'cartao-cartao',
          label: 'Cartão',
          value: f.selecionados.cartao,
          options: opcoes(f.cartoes),
          onChange: f.selecionarCartao,
        },
        {
          id: 'cartao-ultima',
          label: 'Parcelas',
          value: f.ultimaParcela,
          options: ULTIMA_PARCELA,
          onChange: f.setUltimaParcela,
        },
      ]}
    >
      <SetasDeMes
        aoAndar={(passo) => void f.andarMes(passo)}
        semAnterior={!f.temMesAnterior}
        semProximo={!f.temProximoMes}
      />
      <Dica title="Seu teto de gastos no cartão. Vem do cadastro da pessoa; se mudar aqui, vale para este mês e os seguintes. Apagar volta a usar o do cadastro.">
        <TextField
          size="small"
          label="Orçamento mensal"
          value={orcamentoTexto}
          placeholder={
            f.orcamentoDisponivel ? 'Definir' : f.orcamentoSemCadastro ? 'Pessoa sem cadastro' : 'Escolha uma pessoa'
          }
          disabled={!f.orcamentoDisponivel}
          helperText={f.orcamentoDoCadastro ? 'Do cadastro' : f.orcamentoHerdado ? 'Mesmo do mês anterior' : undefined}
          onChange={(e) => setOrcamentoTexto(maskCurrencyInput(e.target.value.replace('-', '')))}
          onBlur={confirmarOrcamento}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              void confirmarOrcamento();
            }
          }}
          slotProps={{
            htmlInput: { inputMode: 'decimal' },
            input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> },
          }}
          fullWidth
          sx={{ '& .MuiFormHelperText-root': { position: 'absolute', bottom: -18, m: 0 } }}
        />
      </Dica>
    </FilterBar>
  );
}
