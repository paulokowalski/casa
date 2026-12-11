/**
 * Ordem dos pedidos de uma leitura que se repete: só a resposta do pedido mais recente vale (uma resposta velha não
 * sobrescreve a nova) e a leitura automática espera a anterior terminar (API lenta não descarta tudo).
 */
export function controleDePedidos() {
  let ultimo = 0;
  let emCurso = false;
  return {
    /** Começa um pedido e devolve o número dele. */
    iniciar(): number {
      emCurso = true;
      return ++ultimo;
    },
    /** Diz se a resposta do pedido ainda vale (é a do mais recente). */
    vale: (pedido: number) => pedido === ultimo,
    /** Marca o fim do pedido; só o mais recente libera a próxima leitura automática. */
    terminar(pedido: number) {
      if (pedido === ultimo) emCurso = false;
    },
    /** Descarta os pedidos em curso (a tela já gravou um dado mais novo que o deles). */
    invalidar() {
      ultimo++;
      emCurso = false;
    },
    ocupado: () => emCurso,
  };
}

export type ControleDePedidos = ReturnType<typeof controleDePedidos>;
