import { describe, expect, it, vi } from 'vitest';
import { carregarTudo, type ApiInicial } from './carregar';
import type { Crianca, Familia } from '../../types/crescimento';

const familia = (id: string) => ({ id, nome: `Família ${id}` }) as Familia;
const crianca = (id: string) => ({ id, nome: `Criança ${id}` }) as Crianca;

function apiFalsa(sobrescrever: Partial<ApiInicial> = {}): ApiInicial {
  return {
    abrirFotos: vi.fn().mockResolvedValue(undefined),
    familias: vi.fn().mockResolvedValue([familia('a'), familia('b')]),
    criancas: vi.fn((id: string) => Promise.resolve([crianca(`${id}1`)])),
    ...sobrescrever,
  };
}

describe('carregarTudo', () => {
  it('junta as crianças de todas as famílias', async () => {
    const r = await carregarTudo(apiFalsa());
    expect(r.familias.map((f) => f.id)).toEqual(['a', 'b']);
    expect(r.criancas.map((c) => c.id)).toEqual(['a1', 'b1']);
  });

  it('só devolve os dados depois de abrir as fotos, para as imagens já virem com o login', async () => {
    let liberar: () => void = () => {};
    const abrirFotos = vi.fn(() => new Promise<void>((r) => (liberar = r)));
    let pronto = false;
    const carregando = carregarTudo(apiFalsa({ abrirFotos })).then(() => (pronto = true));
    await new Promise((r) => setTimeout(r, 0));
    expect(abrirFotos).toHaveBeenCalledOnce();
    expect(pronto).toBe(false);
    liberar();
    await carregando;
    expect(pronto).toBe(true);
  });

  it('se não conseguir abrir as fotos, a tela carrega do mesmo jeito', async () => {
    const r = await carregarTudo(apiFalsa({ abrirFotos: vi.fn().mockRejectedValue(new Error('fora do ar')) }));
    expect(r.criancas).toHaveLength(2);
  });

  it('sem família, nada de crianças', async () => {
    const r = await carregarTudo(apiFalsa({ familias: vi.fn().mockResolvedValue([]) }));
    expect(r).toEqual({ familias: [], criancas: [] });
  });

  it('erro ao carregar as famílias aparece para a tela', async () => {
    const familias = vi.fn().mockRejectedValue(new Error('Não foi possível carregar as famílias.'));
    await expect(carregarTudo(apiFalsa({ familias }))).rejects.toThrow('Não foi possível carregar as famílias.');
  });
});
