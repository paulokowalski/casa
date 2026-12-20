export const ERRO_PADRAO = 'Não foi possível concluir. Tente de novo.';

export function mensagemDoErro(erro: unknown, padrao: string = ERRO_PADRAO): string {
  return erro instanceof Error && erro.message ? erro.message : padrao;
}
