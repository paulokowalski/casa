import { useEffect, useMemo, useState } from 'react';
import { useUsuario } from '../contexts/AuthContext';
import { usePessoa } from '../contexts/PessoaContext';
import { carregarDadosDoMes, type DadosDoMes } from '../lib/financas/dadosDoMes';
import { semAsMarcadas, type Marcadas, type Pendencia } from '../lib/financas/pendencias';
import { calcularVisao, type VisaoMensal } from '../lib/financas/visaoMensal';
import { carregarPendencias } from '../services/pendencias';
import { mesPadrao } from '../utils/mesPadrao';

export interface MesFinancas {
  ano: number;
  mes: number;
  dados: DadosDoMes | null;
  visao: VisaoMensal | null;
}

export interface FinancasHome {
  /** Nulo = o usuário logado não é uma pessoa das finanças. */
  temPessoa: boolean;
  pessoaId: number | null;
  estado: 'carregando' | 'ok' | 'erro';
  pendencias: Pendencia[];
  /** Mês seguinte: o que a Gestão Financeira abre e o quadro da tela inicial mostra. */
  proximo: MesFinancas;
}

interface FinancasLidas {
  pessoaId: number;
  carga: number;
  pendencias: Pendencia[];
  proximo: DadosDoMes;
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
    faturas: dados.faturas,
    hoje: new Date(),
  });
}

export function useFinancasHome(versao: number, marcadas: Marcadas): FinancasHome {
  const { id: usuarioId } = useUsuario();
  const { pessoas, loading: carregandoPessoas, erro: erroPessoas } = usePessoa();
  const pessoa = pessoas.find((p) => p.id === usuarioId) ?? null;
  const { ano, mes } = mesPadrao(new Date());
  const [ultimaLeitura, setUltimaLeitura] = useState<FinancasLidas | null>(null);
  const [estado, setEstado] = useState<FinancasHome['estado']>('carregando');

  useEffect(() => {
    if (!pessoa) return;
    let ativo = true;
    setEstado('carregando');
    Promise.all([carregarPendencias(pessoa.id, new Date()), carregarDadosDoMes(pessoa, ano, mes)])
      .then(([pendencias, proximo]) => {
        if (!ativo) return;
        setUltimaLeitura({ pessoaId: pessoa.id, carga: versao, pendencias, proximo });
        setEstado('ok');
      })
      .catch(() => ativo && setEstado('erro'));
    return () => {
      ativo = false;
    };
  }, [pessoa, ano, mes, versao]);

  const semPessoa: FinancasHome['estado'] = carregandoPessoas ? 'carregando' : erroPessoas ? 'erro' : 'ok';
  const pessoaId = pessoa?.id ?? null;
  const lidas = ultimaLeitura?.pessoaId === pessoaId ? ultimaLeitura : null;

  return useMemo(
    () => ({
      temPessoa: pessoaId !== null || erroPessoas !== null,
      pessoaId,
      estado: pessoaId !== null ? estado : semPessoa,
      pendencias: lidas ? semAsMarcadas(lidas.pendencias, marcadas, lidas.carga) : [],
      proximo: { ano, mes, dados: lidas?.proximo ?? null, visao: visaoDe(ano, mes, lidas?.proximo ?? null) },
    }),
    [pessoaId, erroPessoas, estado, semPessoa, lidas, marcadas, ano, mes],
  );
}
