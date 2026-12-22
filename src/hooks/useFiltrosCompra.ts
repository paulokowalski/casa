import { useCallback, useEffect, useRef, useState } from 'react';
import { filtrosService, TODOS } from '../services/financas';
import type { Item, TipoDeLancamento } from '../types/financas';
import { useUsuario } from '../contexts/AuthContext';
import { mesPadrao } from '../utils/mesPadrao';
import { mensagemDoErro } from '../utils/erros';

export interface FiltrosSelecionados {
  ano: string;
  mes: string;
  pessoa: string;
  cartao: string;
}

const ITEM_TODOS: Item = { codigo: TODOS, descricao: 'Todos' };

const achar = (lista: Item[], codigo: string | null | undefined) =>
  codigo ? lista.find((i) => i.codigo.toUpperCase() === codigo.toUpperCase())?.codigo : undefined;

/**
 * Filtros de ano, mês, pessoa e cartão das telas de compras. {@code desejados} (ex.: vindos do endereço) valem na
 * abertura quando existem nas listas; senão, fica o padrão (mês seguinte e a própria pessoa).
 */
export function useFiltrosCompra(desejados?: Partial<FiltrosSelecionados>) {
  const [anos, setAnos] = useState<Item[]>([]);
  const [meses, setMeses] = useState<Item[]>([]);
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
        setMeses(listaMeses);
        const mesInicial = String(padrao.mes).padStart(2, '0');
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
        if (vale()) setMeses(lista);
      } finally {
        if (vale()) setCarregando(false);
      }
    },
    [novaTroca],
  );

  const selecionarMes = useCallback(
    async (mes: string) => {
      const vale = novaTroca();
      setCarregando(true);
      try {
        const ano = selecionados.ano;
        const lista = await listarPessoas(ano, mes).catch(() => []);
        if (!vale()) return;
        setPessoas(lista);
        const pessoa = lista.find((p) => p.codigo === selecionados.pessoa)?.codigo ?? pessoaPadrao(lista);
        const listaCartoes = await listarCartoes(ano, mes, pessoa);
        if (!vale()) return;
        setCartoes([ITEM_TODOS, ...listaCartoes]);
        setSelecionados((s) => ({ ...s, mes, pessoa, cartao: TODOS }));
      } finally {
        if (vale()) setCarregando(false);
      }
    },
    [selecionados.ano, selecionados.pessoa, listarCartoes, listarPessoas, pessoaPadrao, novaTroca],
  );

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
    meses,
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
    selecionarPessoa,
    selecionarCartao,
    completos: Boolean(selecionados.ano && selecionados.mes && selecionados.pessoa),
  };
}
