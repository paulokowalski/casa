import { useEffect, useState } from 'react';
import { comprasService, TODOS } from '../services/financas';
import { idxParaRef, mesIdx } from '../lib/financas/parcelas';
import { MESES_ANTERIORES, MESES_SEGUINTES, separarPeriodo, type ConsultaCartao } from '../lib/financas/consultaCartao';
import type { MesFuturo } from '../lib/financas/proximosMeses';
import type { CompraRegistro, Parcela } from '../types/financas';
import { mensagemDoErro } from '../utils/erros';

export function useParcelasDoCartao(consulta: ConsultaCartao | null, versao: number) {
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [parcelasMes, setParcelasMes] = useState<Parcela[]>([]);
  const [filtradas, setFiltradas] = useState<Parcela[] | null>(null);
  const [parcelasAnteriores, setParcelasAnteriores] = useState<Parcela[][]>([]);
  const [registros, setRegistros] = useState<CompraRegistro[]>([]);
  const [proximos, setProximos] = useState<MesFuturo[] | null>(null);

  useEffect(() => {
    if (!consulta) return;
    let ativo = true;
    const f = consulta;
    setLoading(true);
    setErro(null);
    setProximos(null);
    const idx = mesIdx({ ano: Number(f.ano), mes: Number(f.mes) });
    const filtrarUltima = f.ultimaParcela !== TODOS;
    Promise.all([
      comprasService.parcelasDoPeriodo(
        idxParaRef(idx - MESES_ANTERIORES),
        idxParaRef(idx + MESES_SEGUINTES),
        f.pessoa,
        f.cartao,
      ),
      comprasService.todas(f.pessoa, f.cartao),
      filtrarUltima
        ? comprasService.parcelasDoMes(f.ano, f.mes, f.pessoa, f.cartao, f.ultimaParcela)
        : Promise.resolve(null),
    ])
      .then(([periodo, todas, soUltima]) => {
        if (!ativo) return;
        const separado = separarPeriodo(periodo, idx);
        setParcelasMes(separado.doMes);
        setParcelasAnteriores(separado.anteriores);
        setProximos(separado.proximos);
        setFiltradas(soUltima);
        setRegistros(todas);
      })
      .catch((e: unknown) => {
        if (!ativo) return;
        setErro(mensagemDoErro(e, 'Não foi possível carregar o cartão.'));
        setParcelasMes([]);
        setParcelasAnteriores([]);
        setFiltradas(null);
        setRegistros([]);
      })
      .finally(() => ativo && setLoading(false));
    return () => {
      ativo = false;
    };
  }, [consulta, versao]);

  return { loading, erro, parcelasMes, filtradas, parcelasAnteriores, registros, proximos };
}
