/** Tema escolhido pelo usuário (fica guardado no aparelho) e o modo que vale de fato. */
export type EscolhaTema = 'claro' | 'escuro' | 'sistema';
export type Modo = 'claro' | 'escuro';

export const CHAVE_TEMA = 'casa.tema';
export const ESCOLHAS_TEMA: EscolhaTema[] = ['claro', 'escuro', 'sistema'];
export const ROTULO_TEMA: Record<EscolhaTema, string> = { claro: 'Claro', escuro: 'Escuro', sistema: 'Sistema' };

/** Valor guardado → escolha; qualquer coisa desconhecida (ou nada guardado) segue o sistema. */
export function lerEscolha(guardado: string | null | undefined): EscolhaTema {
  return guardado === 'claro' || guardado === 'escuro' ? guardado : 'sistema';
}

export function modoEfetivo(escolha: EscolhaTema, sistemaEscuro: boolean): Modo {
  if (escolha === 'sistema') return sistemaEscuro ? 'escuro' : 'claro';
  return escolha;
}

/** Trocar de escolha só pede recarregar a página quando o modo que vale muda. */
export function precisaRecarregar(nova: EscolhaTema, sistemaEscuro: boolean, modoDaPagina: Modo): boolean {
  return modoEfetivo(nova, sistemaEscuro) !== modoDaPagina;
}

const NO_NAVEGADOR = typeof window !== 'undefined';
const SISTEMA_ESCURO = '(prefers-color-scheme: dark)';
const sistemaEscuro = () => window.matchMedia(SISTEMA_ESCURO).matches;

export function escolhaAtual(): EscolhaTema {
  if (!NO_NAVEGADOR) return 'sistema';
  try {
    return lerEscolha(localStorage.getItem(CHAVE_TEMA));
  } catch {
    return 'sistema';
  }
}

/** Modo desta carga da página. Fora do navegador (Vitest) fica no escuro, as cores de sempre. */
export const modoDaPagina: Modo = NO_NAVEGADOR ? modoEfetivo(escolhaAtual(), sistemaEscuro()) : 'escuro';

/**
 * As cores são lidas uma vez, ao carregar (muitas telas guardam cores em constantes), então trocar o modo recarrega
 * a página. shortcut: recarrega em vez de trocar ao vivo; se incomodar, passar os tokens para variáveis CSS.
 */
export function escolherTema(escolha: EscolhaTema) {
  try {
    localStorage.setItem(CHAVE_TEMA, escolha);
  } catch {
    return; // armazenamento bloqueado: sem onde guardar, recarregar voltaria ao tema de antes
  }
  if (precisaRecarregar(escolha, sistemaEscuro(), modoDaPagina)) window.location.reload();
}

/**
 * Quando recarregar ao mudar o tema do aparelho (ou de outra aba): nunca com a tela à vista, para não perder um
 * formulário no meio; espera o app ir para o fundo.
 */
export function quandoRecarregar(precisa: boolean, telaOculta: boolean): 'agora' | 'ao-ocultar' | 'nunca' {
  if (!precisa) return 'nunca';
  return telaOculta ? 'agora' : 'ao-ocultar';
}

/** Com "Sistema", acompanha o aparelho; também segue a escolha feita em outra aba. */
export function seguirOSistema() {
  const consulta = window.matchMedia(SISTEMA_ESCURO);
  let pendente = false;
  const conferir = () => {
    const quando = quandoRecarregar(
      precisaRecarregar(escolhaAtual(), consulta.matches, modoDaPagina),
      document.visibilityState === 'hidden',
    );
    pendente = quando === 'ao-ocultar';
    if (quando === 'agora') window.location.reload();
  };
  const aoOcultar = () => {
    if (pendente && document.visibilityState === 'hidden') window.location.reload();
  };
  const aoGuardar = (e: StorageEvent) => {
    if (e.key === CHAVE_TEMA) conferir();
  };
  consulta.addEventListener('change', conferir);
  window.addEventListener('storage', aoGuardar);
  document.addEventListener('visibilitychange', aoOcultar);
  return () => {
    consulta.removeEventListener('change', conferir);
    window.removeEventListener('storage', aoGuardar);
    document.removeEventListener('visibilitychange', aoOcultar);
  };
}
