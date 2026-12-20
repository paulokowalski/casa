import { useEffect, useRef, useState } from 'react';
import { veiculosService } from '../../services/veiculos';
import type { ConsultaFipe, OpcaoFipe } from '../../types/veiculos';
import { codigoFipeValido } from './fichaDoVeiculo';
import { useOpcoes, type Opcoes } from './useOpcoes';
import { mensagemDoErro } from '../../utils/erros';

export type ModoDaPesquisa = 'modelo' | 'codigo';

interface Parametros {
  ativa: boolean;
  marcas: Opcoes;
  aoErrar: (mensagem: string | null) => void;
  aoEncontrar: (consulta: ConsultaFipe) => void;
}

export function usePesquisaFipe({ ativa, marcas, aoErrar, aoEncontrar }: Parametros) {
  const [modo, setModo] = useState<ModoDaPesquisa>('modelo');
  const [marca, setMarca] = useState<OpcaoFipe | null>(null);
  const [modelo, setModelo] = useState<OpcaoFipe | null>(null);
  const [ano, setAno] = useState<OpcaoFipe | null>(null);
  const [codigo, setCodigo] = useState('');
  const [consultando, setConsultando] = useState(false);
  const modelos = useOpcoes();
  const anos = useOpcoes();
  const consultaAtual = useRef(0);

  const { carregar: carregarMarcas } = marcas;
  const semMarcas = marcas.opcoes.length === 0;
  useEffect(() => {
    if (ativa && modo === 'modelo' && semMarcas) carregarMarcas(veiculosService.marcas(), aoErrar);
  }, [ativa, modo, semMarcas, carregarMarcas, aoErrar]);

  const limpar = () => {
    consultaAtual.current++;
    setConsultando(false);
    setMarca(null);
    setModelo(null);
    setAno(null);
    setCodigo('');
    modelos.carregar(null, aoErrar);
    anos.carregar(null, aoErrar);
  };

  const trocarModo = (novo: ModoDaPesquisa) => {
    setModo(novo);
    limpar();
  };

  const consultar = (pedido: Promise<ConsultaFipe>) => {
    const minhaConsulta = ++consultaAtual.current;
    const ehAAtual = () => minhaConsulta === consultaAtual.current;
    setConsultando(true);
    aoErrar(null);
    pedido
      .then((consulta) => ehAAtual() && aoEncontrar(consulta))
      .catch((e: unknown) => ehAAtual() && aoErrar(mensagemDoErro(e)))
      .finally(() => ehAAtual() && setConsultando(false));
  };

  const escolherMarca = (escolhida: OpcaoFipe | null) => {
    setMarca(escolhida);
    setModelo(null);
    setAno(null);
    anos.carregar(null, aoErrar);
    modelos.carregar(escolhida ? veiculosService.modelos(escolhida.codigo) : null, aoErrar);
  };

  const escolherModelo = (escolhido: OpcaoFipe | null) => {
    setModelo(escolhido);
    setAno(null);
    anos.carregar(escolhido && marca ? veiculosService.anos(marca.codigo, escolhido.codigo) : null, aoErrar);
  };

  const escolherAno = (escolhido: OpcaoFipe | null) => {
    setAno(escolhido);
    if (!escolhido) return;
    if (modo === 'codigo') consultar(veiculosService.consultar(codigo.trim(), escolhido.codigo));
    else if (marca && modelo) consultar(veiculosService.consultarModelo(marca.codigo, modelo.codigo, escolhido.codigo));
  };

  const codigoValido = codigoFipeValido(codigo);

  const digitarCodigo = (novo: string) => {
    setCodigo(novo);
    setAno(null);
    anos.carregar(null, aoErrar);
  };

  const buscarAnosDoCodigo = () => {
    if (!codigoValido) return;
    setAno(null);
    aoErrar(null);
    anos.carregar(veiculosService.anosDoCodigo(codigo.trim()), aoErrar);
  };

  return {
    modo,
    marca,
    modelo,
    ano,
    codigo,
    codigoValido,
    consultando,
    marcas,
    modelos,
    anos,
    trocarModo,
    escolherMarca,
    escolherModelo,
    escolherAno,
    digitarCodigo,
    buscarAnosDoCodigo,
  };
}

export type PesquisaFipe = ReturnType<typeof usePesquisaFipe>;
