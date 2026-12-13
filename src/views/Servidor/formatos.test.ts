import { describe, expect, it } from 'vitest';
import { resumoSaudeDiscos } from './formatos';
import type { ServidorDisco, SituacaoDisco } from '../../types/servidor';

const disco = (situacao: SituacaoDisco | null) =>
  ({ nome: 'd', saude: situacao ? { situacao } : null }) as unknown as ServidorDisco;

describe('resumoSaudeDiscos', () => {
  it('é nulo sem discos ou quando nenhum informa SMART', () => {
    expect(resumoSaudeDiscos([])).toBeNull();
    expect(resumoSaudeDiscos([disco(null)])).toBeNull();
  });

  it('diz que todos estão saudáveis, ignorando os sem SMART', () => {
    expect(resumoSaudeDiscos([disco('boa'), disco('boa'), disco(null)])).toBe('todos saudáveis');
  });

  it('conta críticos (com plural) e em atenção', () => {
    expect(resumoSaudeDiscos([disco('critica'), disco('boa')])).toBe('1 crítico');
    expect(resumoSaudeDiscos([disco('critica'), disco('critica'), disco('atencao')])).toBe('2 críticos · 1 em atenção');
    expect(resumoSaudeDiscos([disco('atencao'), disco('atencao')])).toBe('2 em atenção');
  });
});
