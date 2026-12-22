import { useCallback, useEffect, useRef, useState } from 'react';
import { filtrosService, TODOS } from '../services/financas';
import type { Item, TipoDeLancamento } from '../types/financas';
import { useUsuario } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { mesDeEntrada, vizinhoNaLista, type Passo } from '../lib/financas/mesVizinho';
import type { MesRef } from '../lib/financas/parcelas';
import { mesPadrao } from '../utils/mesPadrao';
import { mensagemDoErro } from '../utils/erros';

export interface FiltrosSelecionados {
  ano: string;
  mes: string;
  pessoa: string;
  cartao: string;
}

interface MesesDoAno {
  ano: string;
  meses: Item[];
}

const ITEM_TODOS: Item = { codigo: TODOS, descricao: 'Todos' };

const achar = (lista: Item[], codigo: string | null | undefined) =>
  codigo ? lista.find((i) => i.codigo.toUpperCase() === codigo.toUpperCase())?.codigo : undefined;

const codigos = (lista: Item[]) => lista.map((i) => i.codigo);

const codigoDoMes = (mes: number) => String(mes).padStart(2, '0');

/**
 * Filtros de ano, mês, pessoa e cartão das telas de compras. {@code desejados} (ex.: vindos do endereço) valem na
 * abertura quando existem nas listas; senão, fica o padrão (mês seguinte e a própria pessoa).
 */
export function useFiltrosCompra(desejados?: Partial<FiltrosSelecionados>) {
  const [anos, setAnos] = useState<Item[]>([]);
  const [mesesDoAno, setMesesDoAno] = useState<MesesDoAno>({ ano: '', meses: [] });
  const [pessoas, setPessoas] = useState<Item[]>([]);
  const [cartoes, setCartoes] = useState<Item[]>([ITEM_TODOS]);
  const [categorias, setCategorias] = useState<Item[]>([]);
  const [tiposLancamento, setTiposLancamento] = useState<TipoDeLancamento[]>([]);
  const [selecionados, setSelecionados] = useState<FiltrosSelecionados>({
    ano: '',
    mes: '',
    pessoa: '',
    cartao: TODOS,
  });
  const [carregando, setCarregando] = useState(false);
  /** Mensagem quando as listas iniciais não puderam ser lidas: a tela avisa e oferece tentar de novo. */
  const [erroFiltros, setErroFiltros] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const tentarDeNovo = useCallback(() => setTentativa((t) => t + 1), []);
  const { nome, isAdmin } = useUsuario();
  const { notify } = useToast();
  const ultimosCompletos = useRef({ selecionados, mesesDoAno });
  // Cada troca de ano, mês ou pessoa ganha um número; só a resposta da última troca mexe na tela (trocar de A para B
  // rápido não deixa os cartões de A com B escolhida).
  const ultimaTroca = useRef(0);
  const desejadosNaAbertura = useRef(desejados);

  const listarPessoas = useCallback(
    async (ano: string, mes: string): Promise<Item[]> =>
      isAdmin ? filtrosService.pessoas(ano, mes) : [{ codigo: nome.toUpperCase(), descricao: nome }],
    [isAdmin, nome],
  );
  const pessoaPadrao = useCallback(
    (lista: Item[]) =>
      lista.find((p) => p.codigo.toUpperCase() === nome.toUpperCase())?.codigo ?? lista[0]?.codigo ?? '',
    [nome],
  );

  const listarCartoes = useCallback(
    async (ano: string, mes: string, pessoa: string): Promise<Item[]> =>
      pessoa ? filtrosService.cartoes(ano, mes, pessoa).catch(() => []) : [],
    [],
  );

  useEffect(() => {
    const desejados = desejadosNaAbertura.current;
    let ativo = true;
    (async () => {
      setCarregando(true);
      setErroFiltros(null);
      try {
        const [listaAnos, listaCategorias, listaTipos] = await Promise.all([
          filtrosService.anos(),
          filtrosService.categorias(),
          filtrosService.tiposLancamento(),
        ]);
        if (!ativo) return;
        setAnos(listaAnos);
        setCategorias(listaCategorias);
        setTiposLancamento(listaTipos);
        if (listaAnos.length === 0) return;

        const padrao = mesPadrao();
        const ano =
          achar(listaAnos, desejados?.ano) ??
          listaAnos.find((a) => a.codigo === String(padrao.ano))?.codigo ??
          listaAnos[0].codigo;
        const listaMeses = await filtrosService.meses(ano);
        if (!ativo) return;
        setMesesDoAno({ ano, meses: listaMeses });
        const mesInicial = codigoDoMes(padrao.mes);
        const mes =
          achar(listaMeses, desejados?.mes?.padStart(2, '0')) ??
          listaMeses.find((m) => m.codigo === mesInicial)?.codigo ??
          listaMeses[listaMeses.length - 1]?.codigo ??
          '';

        const listaPessoas = mes ? await listarPessoas(ano, mes) : [];
        if (!ativo) return;
        setPessoas(listaPessoas);
        const pessoa = achar(listaPessoas, desejados?.pessoa) ?? pessoaPadrao(listaPessoas);
        const listaCartoes = await listarCartoes(ano, mes, pessoa);
        if (!ativo) return;
        setCartoes([ITEM_TODOS, ...listaCartoes]);

        const iniciais = { ano, mes, pessoa, cartao: achar(listaCartoes, desejados?.cartao) ?? TODOS };
        setSelecionados(iniciais);
      } catch (e) {
        if (ativo) setErroFiltros(mensagemDoErro(e, 'Não foi possível carregar os filtros.'));
      } finally {
        if (ativo) setCarregando(false);
      }
    })();
    return () => {
      ativo = false;
    };
  }, [tentativa, listarPessoas, pessoaPadrao, listarCartoes]);

  const novaTroca = useCallback(() => {
    const troca = ++ultimaTroca.current;
    return () => troca === ultimaTroca.current;
  }, []);

  const selecionarAno = useCallback(
    async (ano: string) => {
      const vale = novaTroca();
      setSelecionados((s) => ({ ...s, ano, mes: '' }));
      setCarregando(true);
      try {
        const lista = await filtrosService.meses(ano).catch(() => []);
        if (vale()) setMesesDoAno({ ano, meses: lista });
      } finally {
        if (vale()) setCarregando(false);
      }
    },
    [novaTroca],
  );

  const completos = Boolean(selecionados.ano && selecionados.mes && selecionados.pessoa);
  useEffect(() => {
    if (completos && !carregando) ultimosCompletos.current = { selecionados, mesesDoAno };
  }, [completos, carregando, selecionados, mesesDoAno]);

  const trocarMes = useCallback(
    async (ler: (vale: () => boolean) => Promise<void>) => {
      const vale = novaTroca();
      setCarregando(true);
      try {
        await ler(vale);
      } catch (e) {
        if (!vale()) return;
        setSelecionados(ultimosCompletos.current.selecionados);
        setMesesDoAno(ultimosCompletos.current.mesesDoAno);
        notify(mensagemDoErro(e, 'Não foi possível trocar de mês.'), 'error');
      } finally {
        if (vale()) setCarregando(false);
      }
    },
    [novaTroca, notify],
  );

  const lerMes = useCallback(
    async (ano: string, mes: string, vale: () => boolean) => {
      const lista = await listarPessoas(ano, mes);
      if (!vale()) return;
      const pessoa = achar(lista, selecionados.pessoa) ?? pessoaPadrao(lista);
      const listaCartoes = pessoa ? await filtrosService.cartoes(ano, mes, pessoa) : [];
      if (!vale()) return;
      setPessoas(lista);
      setCartoes([ITEM_TODOS, ...listaCartoes]);
      setSelecionados({ ano, mes, pessoa, cartao: achar(listaCartoes, selecionados.cartao) ?? TODOS });
    },
    [selecionados.pessoa, selecionados.cartao, listarPessoas, pessoaPadrao],
  );

  const irParaMes = useCallback(
    (ref: MesRef) =>
      trocarMes(async (vale) => {
        const ano = String(ref.ano);
        const mes = codigoDoMes(ref.mes);
        setSelecionados((s) => ({ ...s, ano, mes }));
        if (ano !== mesesDoAno.ano) {
          const meses = await filtrosService.meses(ano);
          if (!vale()) return;
          setMesesDoAno({ ano, meses });
        }
        await lerMes(ano, mes, vale);
      }),
    [trocarMes, lerMes, mesesDoAno.ano],
  );

  const selecionarMes = useCallback(
    (mes: string) => irParaMes({ ano: Number(selecionados.ano), mes: Number(mes) }),
    [irParaMes, selecionados.ano],
  );

  const irParaAnoVizinho = useCallback(
    (ano: string, passo: Passo) =>
      trocarMes(async (vale) => {
        setSelecionados((s) => ({ ...s, ano, mes: '' }));
        const meses = await filtrosService.meses(ano);
        if (!vale()) return;
        setMesesDoAno({ ano, meses });
        const mes = mesDeEntrada(codigos(meses), passo);
        if (!mes) return;
        setSelecionados((s) => ({ ...s, mes }));
        await lerMes(ano, mes, vale);
      }),
    [trocarMes, lerMes],
  );

  const mesesConhecidos = mesesDoAno.ano === selecionados.ano && selecionados.mes !== '';
  const mesVizinho = (passo: Passo) => vizinhoNaLista(codigos(mesesDoAno.meses), selecionados.mes, passo);
  const anoVizinho = (passo: Passo) => vizinhoNaLista(codigos(anos), selecionados.ano, passo);
  const temMes = (passo: Passo) => mesesConhecidos && (mesVizinho(passo) ?? anoVizinho(passo)) !== null;

  const andarMes = (passo: Passo) => {
    const mes = mesVizinho(passo);
    if (mes) return selecionarMes(mes);
    const ano = anoVizinho(passo);
    return ano ? irParaAnoVizinho(ano, passo) : Promise.resolve();
  };

  const selecionarPessoa = useCallback(
    async (pessoa: string) => {
      const vale = novaTroca();
      setSelecionados((s) => ({ ...s, pessoa, cartao: TODOS }));
      setCarregando(true);
      try {
        const lista = await listarCartoes(selecionados.ano, selecionados.mes, pessoa);
        if (vale()) setCartoes([ITEM_TODOS, ...lista]);
      } finally {
        if (vale()) setCarregando(false);
      }
    },
    [selecionados.ano, selecionados.mes, listarCartoes, novaTroca],
  );

  const selecionarCartao = useCallback(
    (cartao: string) => setSelecionados((s) => ({ ...s, cartao: cartao || TODOS })),
    [],
  );

  return {
    anos,
    meses: mesesDoAno.meses,
    pessoas,
    cartoes,
    categorias,
    tiposLancamento,
    selecionados,
    carregando,
    erroFiltros,
    tentarDeNovo,
    selecionarAno,
    selecionarMes,
    irParaMes,
    andarMes,
    temMesAnterior: temMes(-1),
    temProximoMes: temMes(1),
    selecionarPessoa,
    selecionarCartao,
    completos,
  };
}
