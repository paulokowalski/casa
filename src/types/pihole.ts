export type EstadoBloqueio = 'LIGADO' | 'DESLIGADO' | 'FALHOU' | 'DESCONHECIDO';
export type TipoDominio = 'PERMITIDO' | 'BLOQUEADO';
export type FormaDominio = 'EXATO' | 'REGEX';
export type TipoLista = 'BLOQUEIO' | 'PERMISSAO';
export type SituacaoLista = 'NUNCA_BAIXADA' | 'ATUALIZADA' | 'SEM_MUDANCA' | 'FALHOU_USANDO_COPIA' | 'FALHOU';

export interface BloqueioPihole {
  estado: EstadoBloqueio;
  /** segundos até o bloqueio voltar sozinho (pausa com tempo) */
  segundosRestantes: number | null;
}

export interface ServidorDnsPihole {
  nome: string | null;
  ip: string | null;
  porta: number | null;
  consultas: number;
  tempoMs: number | null;
}

export interface PontoPihole {
  hora: string | null;
  total: number;
  bloqueadas: number;
  doCache: number;
  encaminhadas: number;
}

export interface ResumoPihole {
  bloqueio: BloqueioPihole;
  consultas: {
    total: number;
    bloqueadas: number;
    pctBloqueadas: number;
    dominiosUnicos: number;
    encaminhadas: number;
    doCache: number;
    porSegundo: number;
  };
  clientes: { ativos: number; total: number };
  listaDeBloqueio: { dominios: number; atualizadaEm: string | null };
  servidoresDns: ServidorDnsPihole[];
  tipos: Record<string, number>;
  situacoes: Record<string, number>;
  historico: PontoPihole[];
}

export interface ItemRankingPihole {
  nome: string | null;
  /** IP do aparelho; vazio para domínio */
  ip: string | null;
  consultas: number;
}

export interface RankingPihole {
  dominios: ItemRankingPihole[];
  bloqueados: ItemRankingPihole[];
  clientes: ItemRankingPihole[];
}

export interface ConsultaPihole {
  id: number;
  hora: string | null;
  tipo: string | null;
  dominio: string | null;
  cname: string | null;
  situacao: string | null;
  bloqueada: boolean;
  clienteIp: string | null;
  clienteNome: string | null;
  resposta: string | null;
  respostaMs: number | null;
  servidorDns: string | null;
}

export interface PaginaConsultasPihole {
  consultas: ConsultaPihole[];
  cursor: number | null;
  total: number;
  filtradas: number;
}

export interface FiltroConsultasPihole {
  dominio?: string;
  cliente?: string;
  tipo?: string;
  situacao?: string;
  inicio?: number;
  cursor?: number | null;
  quantidade?: number;
}

export interface AparelhoPihole {
  id: number;
  mac: string | null;
  fabricante: string | null;
  interfaceDeRede: string | null;
  vistoPrimeiro: string | null;
  ultimaConsulta: string | null;
  consultas: number;
  enderecos: { ip: string | null; nome: string | null; vistoEm: string | null }[];
}

export interface SistemaPihole {
  versoes: { componente: string; instalada: string | null; disponivel: string | null; temAtualizacao: boolean }[];
  uso: {
    ligadoSegundos: number;
    memoriaPct: number | null;
    cpuPct: number | null;
    carga: number[];
    ftlMemoriaPct: number | null;
    ftlCpuPct: number | null;
    temperatura: number | null;
  };
  mensagens: { id: number; em: string | null; tipo: string | null; texto: string | null }[];
  banco: { tamanhoBytes: number; consultas: number; desde: string | null };
  /** 0 mostra tudo; 1 esconde domínios; 2 esconde clientes; 3 anônimo */
  nivelDePrivacidade: number | null;
}

export interface DominioPihole {
  id: number;
  dominio: string;
  tipo: TipoDominio;
  forma: FormaDominio;
  comentario: string | null;
  ativo: boolean;
  grupos: number[];
  adicionadoEm: string | null;
  alteradoEm: string | null;
}

export interface NovoDominioPihole {
  dominio: string;
  tipo: TipoDominio;
  forma: FormaDominio;
  comentario?: string;
}

export interface ListaPihole {
  id: number;
  endereco: string;
  tipo: TipoLista;
  comentario: string | null;
  ativa: boolean;
  grupos: number[];
  dominios: number;
  dominiosInvalidos: number;
  situacao: SituacaoLista;
  adicionadaEm: string | null;
  baixadaEm: string | null;
}

export interface NovaListaPihole {
  endereco: string;
  tipo: TipoLista;
  comentario?: string;
}

export interface ResultadoAcaoPihole {
  mensagem: string;
  saida: string[];
}
