import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { criarFilaDeTemperatura, ESPERA_MS, type TemperaturaEscolhida, VALIDADE_MS } from './filaDeTemperatura';

function montar(lido: number | null = 24) {
  const enviados: number[] = [];
  const respostas: { aceitar: () => void; recusar: () => void }[] = [];
  let estado: TemperaturaEscolhida = { pendente: null, enviado: null };
  const fila = criarFilaDeTemperatura(
    (valor) => {
      enviados.push(valor);
      return new Promise<void>((aceitar, recusar) =>
        respostas.push({ aceitar, recusar: () => recusar(new Error('recusado')) }),
      );
    },
    (novo) => (estado = novo),
  );
  fila.aoLer(lido);
  const responder = async (n: number, como: 'aceitar' | 'recusar' = 'aceitar') => {
    respostas[n][como]();
    await vi.advanceTimersByTimeAsync(0);
  };
  return { fila, enviados, responder, estado: () => estado };
}

const passar = (ms: number) => vi.advanceTimersByTimeAsync(ms);

describe('criarFilaDeTemperatura', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('vários toques viram um comando, um segundo depois do último', async () => {
    const { fila, enviados, estado } = montar();
    fila.escolher(25);
    await passar(ESPERA_MS - 1);
    fila.escolher(26);
    await passar(ESPERA_MS - 1);
    expect(enviados).toEqual([]);
    expect(estado().pendente).toBe(26);
    await passar(1);
    expect(enviados).toEqual([26]);
  });

  it('aceito, o valor fica como enviado até a leitura chegar a ele', async () => {
    const { fila, responder, estado } = montar();
    fila.escolher(26);
    await passar(ESPERA_MS);
    await responder(0);
    expect(estado()).toEqual({ pendente: null, enviado: 26 });
    fila.aoLer(25);
    expect(estado().enviado).toBe(26);
    fila.aoLer(26);
    expect(estado().enviado).toBeNull();
  });

  it('sem a leitura chegar, o enviado vale por 2 minutos', async () => {
    const { fila, responder, estado } = montar();
    fila.escolher(26);
    await passar(ESPERA_MS);
    await responder(0);
    await passar(VALIDADE_MS - 1);
    expect(estado().enviado).toBe(26);
    await passar(1);
    expect(estado().enviado).toBeNull();
  });

  it('recusado, volta ao valor da leitura', async () => {
    const { fila, responder, estado } = montar();
    fila.escolher(26);
    await passar(ESPERA_MS);
    await responder(0, 'recusar');
    expect(estado()).toEqual({ pendente: null, enviado: null });
  });

  it('voltar ao ajustado antes de enviar não manda nada', async () => {
    const { fila, enviados, estado } = montar();
    fila.escolher(25);
    fila.escolher(24);
    await passar(ESPERA_MS);
    expect(enviados).toEqual([]);
    expect(estado().pendente).toBeNull();
  });

  it('voltar ao valor da leitura depois de um comando aceito manda outro', async () => {
    const { fila, enviados, responder } = montar();
    fila.escolher(25);
    await passar(ESPERA_MS);
    await responder(0);
    fila.escolher(24);
    await passar(ESPERA_MS);
    expect(enviados).toEqual([25, 24]);
  });

  it('toque durante o envio espera a resposta e manda só o último', async () => {
    const { fila, enviados, responder, estado } = montar();
    fila.escolher(25);
    await passar(ESPERA_MS);
    fila.escolher(26);
    fila.escolher(27);
    await passar(ESPERA_MS * 5);
    expect(enviados).toEqual([25]);
    expect(estado().pendente).toBe(27);
    await responder(0);
    expect(enviados).toEqual([25, 27]);
    await responder(1);
    expect(estado()).toEqual({ pendente: null, enviado: 27 });
  });

  it('resposta no meio da espera do toque novo não adianta o envio', async () => {
    const { fila, enviados, responder } = montar();
    fila.escolher(25);
    await passar(ESPERA_MS);
    fila.escolher(26);
    await responder(0);
    expect(enviados).toEqual([25]);
    await passar(ESPERA_MS);
    expect(enviados).toEqual([25, 26]);
  });

  it('recusa com toque mais novo na fila manda o mais novo', async () => {
    const { fila, enviados, responder } = montar();
    fila.escolher(25);
    await passar(ESPERA_MS);
    fila.escolher(26);
    await passar(ESPERA_MS);
    await responder(0, 'recusar');
    expect(enviados).toEqual([25, 26]);
  });

  it('descartar cancela o que ainda não foi enviado', async () => {
    const { fila, enviados, estado } = montar();
    fila.escolher(26);
    fila.descartar();
    await passar(ESPERA_MS);
    expect(enviados).toEqual([]);
    expect(estado().pendente).toBeNull();
  });

  it('descartar durante o envio cancela o toque que esperava na fila', async () => {
    const { fila, enviados, responder } = montar();
    fila.escolher(25);
    await passar(ESPERA_MS);
    fila.escolher(26);
    fila.descartar();
    await responder(0);
    await passar(ESPERA_MS);
    expect(enviados).toEqual([25]);
  });

  it('encerrar manda na hora o que estava esperando, uma vez só', async () => {
    const { fila, enviados } = montar();
    fila.escolher(26);
    fila.encerrar();
    expect(enviados).toEqual([26]);
    await passar(ESPERA_MS);
    expect(enviados).toEqual([26]);
  });

  it('encerrar durante um envio manda o último depois da resposta', async () => {
    const { fila, enviados, responder } = montar();
    fila.escolher(25);
    await passar(ESPERA_MS);
    fila.escolher(26);
    fila.encerrar();
    expect(enviados).toEqual([25]);
    await responder(0);
    expect(enviados).toEqual([25, 26]);
  });

  it('encerrar sem nada esperando não manda nada', () => {
    const { fila, enviados } = montar();
    fila.encerrar();
    expect(enviados).toEqual([]);
  });

  it('sem leitura do ajustado, qualquer escolha é enviada', async () => {
    const { fila, enviados } = montar(null);
    fila.escolher(24);
    await passar(ESPERA_MS);
    expect(enviados).toEqual([24]);
  });
});
