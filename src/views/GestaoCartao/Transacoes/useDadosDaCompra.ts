import { useState } from 'react';
import { useUsuario } from '../../../contexts/AuthContext';
import { usePessoa } from '../../../contexts/PessoaContext';
import { dadosDaParcela, dadosDeCompraNova, lerUltima, type DadosDaCompra } from '../../../lib/financas/transacao';
import type { Item, Parcela } from '../../../types/financas';
import { todayISO } from '../../../utils/format';

interface Origem {
  parcela: Parcela | null;
  tiposLancamento: Item[];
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
    setDados((atual) => ({ ...atual, [campo]: valor }));

  return { dados, mudar };
}
