import { useEffect, useState } from 'react';
import type { Pessoa } from '../contexts/PessoaContext';
import { carregarDadosDoMes, type DadosDoMes } from '../lib/financas/dadosDoMes';
import { mensagemDoErro } from '../utils/erros';

export interface MesDaPessoa {
  pessoa: Pessoa | null;
  ano: number;
  mes: number;
  versao: number;
}

export const chaveDoMes = (pessoa: Pessoa, ano: number, mes: number) => `${pessoa.id}|${ano}|${mes}`;

export function useDadosDoMes({ pessoa, ano, mes, versao }: MesDaPessoa) {
  const [dadosLidos, setDados] = useState<DadosDoMes | null>(null);
  const [dadosDe, setDadosDe] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const chave = pessoa ? chaveDoMes(pessoa, ano, mes) : null;
  const dadosDaTela = dadosDe !== null && dadosDe === chave ? dadosLidos : null;

  useEffect(() => {
    if (!pessoa) return;
    let ativo = true;
    setLoading(true);
    setErro(null);
    const desta = chaveDoMes(pessoa, ano, mes);
    carregarDadosDoMes(pessoa, ano, mes)
      .then((d) => {
        if (!ativo) return;
        setDados(d);
        setDadosDe(desta);
      })
      .catch((e: unknown) => ativo && setErro(mensagemDoErro(e, 'Erro ao carregar.')))
      .finally(() => ativo && setLoading(false));
    return () => {
      ativo = false;
    };
  }, [pessoa, ano, mes, versao]);

  return { dados: dadosDaTela, setDados, loading, erro };
}
