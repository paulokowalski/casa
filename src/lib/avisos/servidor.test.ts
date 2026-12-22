import { describe, expect, it } from 'vitest';
import type { InternetAgora, ServidorHost } from '../../types/servidor';
import { avisosInternet, avisosServidor } from './servidor';

describe('links dos avisos do servidor', () => {
  it('problema do servidor abre a aba Sistema', () => {
    const host = { alertas: { alertados: ['disco'], pendentes: [] } } as unknown as ServidorHost;
    expect(avisosServidor(host)[0].link).toBe('/servidor?aba=sistema');
  });

  it('internet fora do ar abre a aba Internet', () => {
    const agora = { desatualizado: false, online: false } as unknown as InternetAgora;
    expect(avisosInternet(agora, [])[0].link).toBe('/servidor?aba=internet');
  });
});
