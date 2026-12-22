import { useState } from 'react';
import { useUsuario } from '../../../contexts/AuthContext';
import { usePessoa } from '../../../contexts/PessoaContext';
import {
  dadosDaParcela,
  dadosDeCompraNova,
  lerUltima,
  mudarDados,
  type DadosDaCompra,
} from '../../../lib/financas/transacao';
import type { Item, Parcela, TipoDeLancamento } from '../../../types/financas';
import { todayISO } from '../../../utils/format';

interface Origem {
  parcela: Parcela | null;
  tiposLancamento: TipoDeLancamento[];
  categorias: Item[];
  cartaoPadrao: string | undefined;
}

export function useDadosDaCompra({ parcela, tiposLancamento, categorias, cartaoPadrao }: Origem) {
  const { pessoas } = usePessoa();
  const usuario = useUsuario();
  const [dados, setDados] = useState<DadosDaCompra>(() => {
    if (parcela)
      return dadosDaParcela(
        parcela,
        pessoas.map((p) => p.nome),
        tiposLancamento,
        categorias,
        todayISO(),
      );
    const pessoa = pessoas.find((p) => p.id === usuario.id)?.nome ?? usuario.nome;
    const ultima = lerUltima(localStorage);
    return dadosDeCompraNova({ pessoa, hoje: todayISO(), cartaoPadrao, ultima, tiposLancamento, categorias });
  });

  const mudar = <K extends keyof DadosDaCompra>(campo: K, valor: DadosDaCompra[K]) =>
    setDados((atual) => mudarDados(atual, campo, valor, tiposLancamento));

  return { dados, mudar };
}
