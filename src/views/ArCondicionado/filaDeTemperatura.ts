export const ESPERA_MS = 1_000;
export const VALIDADE_MS = 2 * 60_000;

export interface TemperaturaEscolhida {
  pendente: number | null;
  enviado: number | null;
}

export const NADA_ESCOLHIDO: TemperaturaEscolhida = { pendente: null, enviado: null };

export function criarFilaDeTemperatura(
  enviar: (valor: number) => Promise<void>,
  aoMudar: (escolhida: TemperaturaEscolhida) => void,
) {
  let escolhida = NADA_ESCOLHIDO;
  let lido: number | null = null;
  let enviando = false;
  let espera: ReturnType<typeof setTimeout> | undefined;
  let validade: ReturnType<typeof setTimeout> | undefined;

  const mudar = (novo: Partial<TemperaturaEscolhida>) => {
    escolhida = { ...escolhida, ...novo };
    aoMudar(escolhida);
  };

  const pararEspera = () => {
    clearTimeout(espera);
    espera = undefined;
  };

  const aceitar = (valor: number) => {
    clearTimeout(validade);
    validade = setTimeout(() => mudar({ enviado: null }), VALIDADE_MS);
    mudar({ enviado: valor });
  };

  const mandar = async () => {
    pararEspera();
    const valor = escolhida.pendente;
    if (valor === null || enviando) return;
    if (valor === (escolhida.enviado ?? lido)) {
      mudar({ pendente: null });
      return;
    }
    enviando = true;
    const aceito = await enviar(valor).then(
      () => true,
      () => false,
    );
    enviando = false;
    if (aceito) aceitar(valor);
    if (escolhida.pendente === valor) mudar({ pendente: null });
    if (espera === undefined) void mandar();
  };

  return {
    escolher(valor: number) {
      pararEspera();
      espera = setTimeout(() => void mandar(), ESPERA_MS);
      mudar({ pendente: valor });
    },
    descartar() {
      pararEspera();
      mudar({ pendente: null });
    },
    aoLer(ajustado: number | null) {
      lido = ajustado;
      if (escolhida.enviado !== null && escolhida.enviado === ajustado) mudar({ enviado: null });
    },
    encerrar() {
      if (espera !== undefined) void mandar();
    },
  };
}
