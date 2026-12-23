import { useEffect, useState } from 'react';
import type { Pessoa } from '../contexts/PessoaContext';
import { carregarDadosDaVisao, type DadosDoMes } from '../lib/financas/dadosDoMes';
import { mensagemDoErro } from '../utils/erros';

export interface MesDaPessoa {
  pessoas: Pessoa[];
  ano: number;
  mes: number;
  versao: number;
}

export const chaveDoMes = (pessoas: Pessoa[], ano: number, mes: number) =>
  `${pessoas.map((p) => p.id).join(',')}|${ano}|${mes}`;

export function useDadosDoMes({ pessoas, ano, mes, versao }: MesDaPessoa) {
  const [dadosLidos, setDados] = useState<DadosDoMes | null>(null);
  const [dadosDe, setDadosDe] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const chave = pessoas.length > 0 ? chaveDoMes(pessoas, ano, mes) : null;
  const dadosDaTela = dadosDe !== null && dadosDe === chave ? dadosLidos : null;

  useEffect(() => {
    if (pessoas.length === 0) return;
    let ativo = true;
    setLoading(true);
    setErro(null);
    const desta = chaveDoMes(pessoas, ano, mes);
    carregarDadosDaVisao(pessoas, ano, mes)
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
  }, [pessoas, ano, mes, versao]);

  return { dados: dadosDaTela, setDados, loading, erro };
}
