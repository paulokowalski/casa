import { beforeEach, describe, expect, it, vi } from 'vitest';

const { del } = vi.hoisted(() => ({ del: vi.fn() }));
vi.mock('./api', () => ({
  api: { delete: del, get: vi.fn(), post: vi.fn() },
  SOBREVIVE_A_SAIDA: { adapter: 'fetch' },
}));

import { authService } from './auth';

describe('authService.fecharFotos', () => {
  beforeEach(() => {
    del.mockReset();
  });

  it('apaga o cookie das fotos na API, mesmo com a página fechando', async () => {
    del.mockResolvedValue({ data: undefined });
    await authService.fecharFotos();
    expect(del).toHaveBeenCalledWith('/v1/crescimento/fotos/sessao', { adapter: 'fetch' });
  });

  it('não falha se a API estiver fora (o cookie vence junto com o login)', async () => {
    del.mockRejectedValue(new Error('rede'));
    await expect(authService.fecharFotos()).resolves.toBeUndefined();
  });
});
