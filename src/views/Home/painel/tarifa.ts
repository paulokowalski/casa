const CHAVE_TARIFA = 'casa.dashboard.tarifaKwh';
export const TARIFA_PADRAO = 0.95;

export interface TarifaApi {
  reaisPorKwh: number | null;
}

export function lerTarifa(): number {
  try {
    const v = Number(window.localStorage.getItem(CHAVE_TARIFA));
    return isFinite(v) && v > 0 ? v : TARIFA_PADRAO;
  } catch {
    return TARIFA_PADRAO;
  }
}

export function gravarTarifaLocal(v: number) {
  try {
    window.localStorage.setItem(CHAVE_TARIFA, String(v));
  } catch {}
}

/** Tarifa que o usuário pôs neste aparelho; nulo quando é a padrão. */
export function tarifaLocalPropria(): number | null {
  const v = lerTarifa();
  return v === TARIFA_PADRAO ? null : v;
}
