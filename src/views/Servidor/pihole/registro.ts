import type { ConsultaPihole, FiltroConsultasPihole, TipoDominio } from '../../../types/pihole';

export interface CamposDoFiltro {
  dominio: string;
  cliente: string;
  situacao: string;
  tipo: string;
}

export function camposDoFiltro(filtro: FiltroConsultasPihole): CamposDoFiltro {
  return {
    dominio: filtro.dominio ?? '',
    cliente: filtro.cliente ?? '',
    situacao: filtro.situacao ?? '',
    tipo: filtro.tipo ?? '',
  };
}

export function filtroDosCampos(campos: CamposDoFiltro): FiltroConsultasPihole {
  return {
    dominio: campos.dominio.trim() || undefined,
    cliente: campos.cliente.trim() || undefined,
    situacao: campos.situacao || undefined,
    tipo: campos.tipo || undefined,
  };
}

export function nomeDoAparelho(consulta: ConsultaPihole): string {
  return consulta.clienteNome || consulta.clienteIp || '—';
}

export function regraContraria(consulta: ConsultaPihole): TipoDominio {
  return consulta.bloqueada ? 'PERMITIDO' : 'BLOQUEADO';
}
