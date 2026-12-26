import { describe, expect, it, vi } from 'vitest';
import { avisoDaSaida, expirarSessao, sairDoSistema, SESSAO_EXPIRADA } from './saida';

describe('sairDoSistema', () => {
  it('apaga o cookie das fotos e encerra a sessão sem aviso', () => {
    const fecharFotos = vi.fn().mockResolvedValue(undefined);
    const encerrar = vi.fn();
    sairDoSistema({ fecharFotos, encerrar });
    expect(fecharFotos).toHaveBeenCalledOnce();
    expect(encerrar).toHaveBeenCalledWith(null);
  });

  it('encerra na hora, sem esperar a API responder', () => {
    const encerrar = vi.fn();
    sairDoSistema({ fecharFotos: () => new Promise<void>(() => {}), encerrar });
    expect(encerrar).toHaveBeenCalledOnce();
  });

  it('encerra mesmo se apagar o cookie falhar', async () => {
    const encerrar = vi.fn();
    sairDoSistema({ fecharFotos: () => Promise.reject(new Error('rede')), encerrar });
    await Promise.resolve();
    expect(encerrar).toHaveBeenCalledWith(null);
  });

  it('pede para apagar o cookie antes de limpar o login', () => {
    const ordem: string[] = [];
    sairDoSistema({
      fecharFotos: () => {
        ordem.push('fotos');
        return Promise.resolve();
      },
      encerrar: () => ordem.push('encerrar'),
    });
    expect(ordem).toEqual(['fotos', 'encerrar']);
  });
});

describe('expirarSessao', () => {
  it('encerra com o aviso de sessão vencida, sem depender da API', () => {
    const encerrar = vi.fn();
    const fecharFotos = vi.fn();
    expirarSessao({ fecharFotos, encerrar });
    expect(encerrar).toHaveBeenCalledWith(SESSAO_EXPIRADA);
    expect(fecharFotos).not.toHaveBeenCalled();
  });
});

describe('avisoDaSaida', () => {
  const agora = Date.parse('2026-12-26T12:00:00Z');

  it('só diz que expirou quando o prazo da aba passou', () => {
    expect(avisoDaSaida({ expiraEm: '2026-12-26T12:00:00Z' }, agora)).toBe(SESSAO_EXPIRADA);
    expect(avisoDaSaida({ expiraEm: '2026-12-26T12:00:01Z' }, agora)).toBeNull();
    expect(avisoDaSaida(null, agora)).toBeNull();
  });
});
