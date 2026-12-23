/** Opção de uma lista da tabela FIPE (marca, modelo ou ano-modelo). */
export interface OpcaoFipe {
  codigo: string;
  nome: string;
}

/** Dados e valor de um carro na tabela FIPE do mês. */
export interface ConsultaFipe {
  codigoFipe: string;
  /** Código do ano-modelo na FIPE (ex.: "2011-3"; 32000 = zero km). */
  anoModelo: string;
  marca: string;
  modelo: string;
  ano: number;
  combustivel: string;
  valor: number;
  /** MM/AAAA */
  mesReferencia: string;
}

/** Ficha técnica preenchida à mão; todos os campos são opcionais. */
export interface FichaTecnica {
  placa: string | null;
  cor: string | null;
  motor: string | null;
  potenciaCv: number | null;
  cambio: string | null;
  /** km/l */
  consumoCidade: number | null;
  /** km/l */
  consumoEstrada: number | null;
  quilometragem: number | null;
  observacoes: string | null;
}

export interface PontoFipe {
  /** MM/AAAA */
  mesReferencia: string;
  valor: number;
}

export type TipoDeCuidado = 'IPVA' | 'LICENCIAMENTO' | 'SEGURO' | 'REVISAO' | 'OUTRO';
export type SituacaoDoCuidado = 'EM_DIA' | 'PROXIMO' | 'VENCIDO' | 'SEM_PROXIMA';

export interface ProximaVez {
  proximaData: string | null;
  proximaKm: number | null;
}

export interface CuidadoInput extends ProximaVez {
  tipo: TipoDeCuidado;
  nome: string | null;
}

export interface Cuidado extends CuidadoInput {
  id: string;
  titulo: string;
  previsaoPorKm: string | null;
  feitoEm: string | null;
  situacao: SituacaoDoCuidado;
}

export interface QuilometragemRegistrada {
  id: string;
  km: number;
  data: string | null;
  kmPorMes: number | null;
}

export interface Veiculo {
  id: string;
  apelido: string;
  codigoFipe: string;
  anoModelo: string;
  marca: string;
  modelo: string;
  ano: number;
  combustivel: string;
  ficha: FichaTecnica;
  /** Último valor registrado (null = ainda sem histórico). */
  valorAtual: number | null;
  mesReferencia: string | null;
  /** Do mais antigo ao mais recente. */
  historico: PontoFipe[];
  quilometragem: QuilometragemRegistrada | null;
  cuidados: Cuidado[];
  atualizadoEm: string;
}

export type CarroDaApi = Omit<Veiculo, 'quilometragem' | 'cuidados'> &
  Partial<Pick<Veiculo, 'quilometragem' | 'cuidados'>>;

export interface VeiculoInput {
  apelido: string;
  codigoFipe: string;
  anoModelo: string;
  ficha: FichaTecnica;
}
