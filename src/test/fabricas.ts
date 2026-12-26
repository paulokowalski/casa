import type { ItemAgenda } from '../types/agenda';
import type { Conta, Fatura, Lancamento } from '../types/contas';
import type { Parcela } from '../types/financas';
import type { OfertaPreco, ProdutoMonitorado, ResumoPreco } from '../types/precos';
import type { Cuidado, Veiculo } from '../types/veiculos';

export function lancamento(campos: Partial<Lancamento> = {}): Lancamento {
  return {
    id: 'l1',
    contaId: 'c1',
    descricao: 'Luz',
    categoria: 'Casa',
    tipo: 'RECORRENTE',
    competencia: '2026-03',
    vencimento: '2026-03-10',
    numeroParcela: null,
    totalParcelas: null,
    valor: 100,
    valorEstimado: false,
    paga: false,
    dataPagamento: null,
    debitoAutomatico: false,
    valorVariavel: false,
    ...campos,
  };
}

export function conta(campos: Partial<Conta> = {}): Conta {
  return {
    id: 'c1',
    pessoaId: 1,
    categoriaId: null,
    categoria: 'Casa',
    descricao: 'Financiamento',
    tipo: 'PARCELADA',
    valor: 500,
    diaVencimento: 10,
    competenciaInicio: '2026-01',
    competenciaFim: '2026-12',
    parcelaInicial: 1,
    totalParcelas: 12,
    jurosMes: null,
    valorVariavel: false,
    debitoAutomatico: false,
    ativa: true,
    parcelaAtual: null,
    parcelasRestantes: null,
    saldoRestante: null,
    parcelasAntecipadas: 0,
    parcelasAntecipaveis: 0,
    ...campos,
  };
}

export function fatura(campos: Partial<Fatura> = {}): Fatura {
  return {
    cartaoId: 'k1',
    cartao: 'Nubank',
    competencia: '2026-03',
    vencimento: '2026-03-15',
    total: 150,
    paga: false,
    dataPagamento: null,
    ...campos,
  };
}

export function parcela(campos: Partial<Parcela> = {}): Parcela {
  return {
    id: 'p1',
    dataParcela: '2026-03-01',
    dataCompra: '2026-01-15',
    primeiraFatura: '2026-02',
    nomeCompra: 'Geladeira',
    nomeCartao: 'Nubank',
    nomePessoa: 'Fulano',
    numeroParcela: 2,
    numeroTotalParcela: 10,
    ultimaParcela: 'NÃO',
    valorFaltante: 800,
    valorParcela: 100,
    valorTotal: 1000,
    ...campos,
  };
}

export function cuidado(campos: Partial<Cuidado> = {}): Cuidado {
  return {
    id: 'c1',
    tipo: 'IPVA',
    nome: null,
    titulo: 'IPVA',
    proximaData: '2027-06-10',
    proximaKm: null,
    previsaoPorKm: null,
    feitoEm: null,
    situacao: 'EM_DIA',
    ...campos,
  };
}

export function veiculo(campos: Partial<Veiculo> = {}): Veiculo {
  return {
    id: 'v1',
    apelido: 'Carro de teste',
    codigoFipe: '000000-0',
    anoModelo: '2020-1',
    marca: 'Marca',
    modelo: 'Modelo',
    ano: 2020,
    combustivel: 'Gasolina',
    ficha: {
      placa: null,
      cor: null,
      motor: null,
      potenciaCv: null,
      cambio: null,
      consumoCidade: null,
      consumoEstrada: null,
      quilometragem: null,
      observacoes: null,
    },
    valorAtual: null,
    mesReferencia: null,
    historico: [],
    quilometragem: null,
    cuidados: [],
    atualizadoEm: '2026-12-01T10:00:00Z',
    ...campos,
  };
}

export function itemAgenda(campos: Partial<ItemAgenda> = {}): ItemAgenda {
  return {
    chave: 'C-1',
    tipo: 'COMPROMISSO',
    data: '2026-12-12',
    hora: null,
    titulo: 'Reunião',
    detalhe: null,
    local: null,
    valor: null,
    concluido: false,
    compromissoId: '1',
    alerta: 'NO_DIA',
    link: '/agenda',
    dataFim: null,
    repeticao: 'NAO',
    ...campos,
  };
}

export function ofertaDePreco(campos: Partial<OfertaPreco> = {}): OfertaPreco {
  return {
    em: '2026-12-10T12:00:00Z',
    preco: 900,
    loja: 'Loja A',
    fonte: 'Buscapé',
    titulo: null,
    url: null,
    cashback: null,
    ...campos,
  };
}

export function resumoDePreco(campos: Partial<ResumoPreco> = {}): ResumoPreco {
  return {
    ultimo: ofertaDePreco(),
    minimo: ofertaDePreco({ preco: 850 }),
    maximo: 1200,
    media30Dias: 1000,
    buscasDaMedia: 10,
    buscas: 12,
    fontes: [],
    recente: true,
    trintaDias: null,
    noventaDias: null,
    ...campos,
  };
}

export function produtoMonitorado(campos: Partial<ProdutoMonitorado> = {}): ProdutoMonitorado {
  return {
    id: 3,
    nome: 'Console',
    ativo: true,
    termoBusca: 'console x',
    deveConter: [],
    naoConter: [],
    precoAlvo: null,
    precoMinimo: null,
    quedaPct: 10,
    falhasSeguidas: 0,
    resumo: resumoDePreco(),
    pontos: [],
    vigia: null,
    ...campos,
  };
}
