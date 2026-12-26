import type { Sessao } from '../types/auth';

export const SESSAO_EXPIRADA = 'Sua sessão expirou. Entre de novo.';

interface Saida {
  /** apaga o cookie que abre as fotos do Crescimento neste navegador */
  fecharFotos: () => Promise<void>;
  /** limpa o login guardado e volta para a tela de entrar, com o aviso (ou sem, se null) */
  encerrar: (motivo: string | null) => void;
}

/** Sair pelo botão: pede para apagar o cookie das fotos e sai na hora, sem esperar nem depender da resposta. */
export function sairDoSistema({ fecharFotos, encerrar }: Saida): void {
  fecharFotos().catch(() => undefined);
  encerrar(null);
}

/** Login vencido: o cookie das fotos vence junto, então só encerra, com o aviso. */
export function expirarSessao({ encerrar }: Saida): void {
  encerrar(SESSAO_EXPIRADA);
}

export const avisoDaSaida = (sessao: Pick<Sessao, 'expiraEm'> | null, agora: number): string | null =>
  sessao && new Date(sessao.expiraEm).getTime() <= agora ? SESSAO_EXPIRADA : null;
