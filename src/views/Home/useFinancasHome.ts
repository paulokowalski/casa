import { useEffect, useMemo, useState } from 'react';
import { useUsuario } from '../../contexts/AuthContext';
import { usePessoa } from '../../contexts/PessoaContext';
import { carregarDadosDoMes, type DadosDoMes } from '../../lib/financas/dadosDoMes';
import { calcularVisao, type VisaoMensal } from '../../lib/financas/visaoMensal';
import { mesPadrao } from '../../utils/mesPadrao';

export interface MesFinancas {
  ano: number;
  mes: number;
  dados: DadosDoMes | null;
  visao: VisaoMensal | null;
}

export interface FinancasHome {
  /** Nulo = o usuário logado não é uma pessoa das finanças. */
  temPessoa: boolean;
  estado: 'carregando' | 'ok' | 'erro';
  /** Mês corrente: vencimentos e atrasos. */
  atual: MesFinancas;
  /** Mês seguinte: o que a Gestão Financeira abre e o quadro da tela inicial mostra. */
  proximo: MesFinancas;
}

function visaoDe(ano: number, mes: number, dados: DadosDoMes | null): VisaoMensal | null {
  if (!dados) return null;
  return calcularVisao({
    ref: { ano, mes },
    lancamentos: dados.lancamentos,
    contas: dados.contas,
    parcelasCartao: dados.parcelasCartao,
    cartaoPorMes: dados.cartaoPorMes,
    renda: dados.renda,
    faturaPaga: dados.faturaPaga,
    hoje: new Date(),
  });
}

/** Finanças da pessoa logada no mês corrente e no seguinte (uma carga para o quadro e os avisos). */
export function useFinancasHome(versao: number): FinancasHome {
  const { id: usuarioId } = useUsuario();
  const { pessoas, loading: carregandoPessoas, erro: erroPessoas } = usePessoa();
  const pessoa = pessoas.find((p) => p.id === usuarioId) ?? null;
  const hoje = new Date();
  const anoAtual = hoje.getFullYear();
  const mesAtual = hoje.getMonth() + 1;
  const { ano: anoProx, mes: mesProx } = mesPadrao(hoje);
  const [dados, setDados] = useState<{ atual: DadosDoMes; proximo: DadosDoMes } | null>(null);
  const [estado, setEstado] = useState<FinancasHome['estado']>('carregando');

  useEffect(() => {
    if (!pessoa) return;
    let ativo = true;
    setEstado('carregando');
    Promise.all([carregarDadosDoMes(pessoa, anoAtual, mesAtual), carregarDadosDoMes(pessoa, anoProx, mesProx)])
      .then(([atual, proximo]) => {
        if (!ativo) return;
        setDados({ atual, proximo });
        setEstado('ok');
      })
      .catch(() => ativo && setEstado('erro'));
    return () => {
      ativo = false;
    };
  }, [pessoa, anoAtual, mesAtual, anoProx, mesProx, versao]);

  const semPessoa: FinancasHome['estado'] = carregandoPessoas ? 'carregando' : erroPessoas ? 'erro' : 'ok';

  return useMemo(
    () => ({
      temPessoa: pessoa !== null || erroPessoas !== null,
      estado: pessoa ? estado : semPessoa,
      atual: {
        ano: anoAtual,
        mes: mesAtual,
        dados: dados?.atual ?? null,
        visao: visaoDe(anoAtual, mesAtual, dados?.atual ?? null),
      },
      proximo: {
        ano: anoProx,
        mes: mesProx,
        dados: dados?.proximo ?? null,
        visao: visaoDe(anoProx, mesProx, dados?.proximo ?? null),
      },
    }),
    [pessoa, erroPessoas, estado, semPessoa, dados, anoAtual, mesAtual, anoProx, mesProx],
  );
}
