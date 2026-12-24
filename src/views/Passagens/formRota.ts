import type { Passagens, RotaPassagem, RotaPassagemInput } from '../../types/passagens';
import { inteiro, reais } from '../../utils/numeroDigitado';

export type Modo = 'datas' | 'janela';

export interface LinhaData {
  ida: string;
  volta: string;
}

export interface Form {
  nome: string;
  ativa: boolean;
  origem: string;
  destino: string;
  modo: Modo;
  somenteIda: boolean;
  datas: LinhaData[];
  inicio: string;
  fim: string;
  passoDias: string;
  duracaoMin: string;
  duracaoMax: string;
  diasSemana: number[];
  precoAlvo: string;
  maxEscalas: string;
  quedaPct: string;
  adultos: string;
  criancas: string;
  bebesAssento: string;
  bebesColo: string;
}

export const VAZIO: Form = {
  nome: '',
  ativa: true,
  origem: '',
  destino: '',
  modo: 'datas',
  somenteIda: false,
  datas: [{ ida: '', volta: '' }],
  inicio: '',
  fim: '',
  passoDias: '1',
  duracaoMin: '5',
  duracaoMax: '7',
  diasSemana: [],
  precoAlvo: '',
  maxEscalas: '1',
  quedaPct: '25',
  adultos: '1',
  criancas: '0',
  bebesAssento: '0',
  bebesColo: '0',
};

export function doRota(r: RotaPassagem): Form {
  const j = r.janela;
  return {
    nome: r.nome,
    ativa: r.ativa,
    origem: r.origem.join(', '),
    destino: r.destino.join(', '),
    modo: j ? 'janela' : 'datas',
    somenteIda: r.somenteIda,
    datas: r.datas.length ? r.datas.map((d) => ({ ida: d.ida, volta: d.volta ?? '' })) : [{ ida: '', volta: '' }],
    inicio: j?.inicio ?? '',
    fim: j?.fim ?? '',
    passoDias: String(j?.passoDias ?? 1),
    duracaoMin: String(j?.duracao?.[0] ?? 5),
    duracaoMax: String(j?.duracao?.[1] ?? 7),
    diasSemana: j?.diasSemana ?? [],
    precoAlvo: r.precoAlvo ? String(r.precoAlvo).replace('.', ',') : '',
    maxEscalas: r.maxEscalas === null ? 'qualquer' : String(r.maxEscalas),
    quedaPct: String(r.quedaPct ?? 25),
    adultos: String(r.adultos ?? 1),
    criancas: String(r.criancas ?? 0),
    bebesAssento: String(r.bebesAssento ?? 0),
    bebesColo: String(r.bebesColo ?? 0),
  };
}

const aeroportos = (t: string) =>
  t
    .split(/[\s,;/]+/)
    .map((a) => a.trim().toUpperCase())
    .filter(Boolean);

export type Erros = Partial<Record<keyof Form, string>>;

/** Erros dos campos numéricos; objeto vazio = tudo certo. */
export function errosDoForm(f: Form): Erros {
  const e: Erros = {};
  const preco = reais(f.precoAlvo);
  if (preco !== null && !(preco > 0)) e.precoAlvo = 'Valor inválido. Ex.: 1.500';
  // a API e o robô trabalham com reais inteiros: centavos seriam cortados sem aviso
  else if (preco !== null && !Number.isInteger(preco)) e.precoAlvo = 'Sem centavos: o alerta compara reais inteiros';
  const queda = inteiro(f.quedaPct);
  if (queda !== null && (Number.isNaN(queda) || queda < 1 || queda > 90)) e.quedaPct = 'Número inteiro de 1 a 90';
  if (f.modo === 'janela') {
    const passo = inteiro(f.passoDias);
    if (passo !== null && (Number.isNaN(passo) || passo < 1)) e.passoDias = 'Número inteiro, 1 ou mais';
    if (!f.somenteIda) {
      const min = inteiro(f.duracaoMin);
      const max = inteiro(f.duracaoMax);
      if (min !== null && (Number.isNaN(min) || min < 1)) e.duracaoMin = 'Número inteiro, 1 ou mais';
      if (max !== null && (Number.isNaN(max) || max < 1)) e.duracaoMax = 'Número inteiro, 1 ou mais';
      else if (min !== null && max !== null && !e.duracaoMin && max < min) e.duracaoMax = 'Menor que o mínimo';
    }
    if (f.inicio && f.fim && f.fim < f.inicio) e.fim = 'Antes do início';
  }
  return e;
}

/** Campos obrigatórios preenchidos. Não vira erro no campo, para o formulário novo não abrir todo vermelho. */
export function completo(f: Form): boolean {
  const quando = f.modo === 'datas' ? f.datas.some((d) => d.ida) : !!(f.inicio && f.fim);
  return !!f.nome.trim() && aeroportos(f.origem).length > 0 && aeroportos(f.destino).length > 0 && quando;
}

export function paraInput(f: Form): RotaPassagemInput {
  return {
    nome: f.nome.trim(),
    ativa: f.ativa,
    origem: aeroportos(f.origem),
    destino: aeroportos(f.destino),
    datas:
      f.modo === 'datas'
        ? f.datas.filter((d) => d.ida).map((d) => ({ ida: d.ida, volta: f.somenteIda || !d.volta ? null : d.volta }))
        : null,
    janela:
      f.modo === 'janela'
        ? {
            inicio: f.inicio,
            fim: f.fim,
            passoDias: inteiro(f.passoDias) ?? 1,
            duracao: f.somenteIda ? undefined : [inteiro(f.duracaoMin) ?? 1, inteiro(f.duracaoMax) ?? 1],
            diasSemana: f.diasSemana.length ? f.diasSemana : undefined,
          }
        : null,
    precoAlvo: reais(f.precoAlvo),
    maxEscalas: f.maxEscalas === 'qualquer' ? null : Number(f.maxEscalas),
    quedaPct: inteiro(f.quedaPct) ?? 25,
    adultos: inteiro(f.adultos) ?? 1,
    criancas: inteiro(f.criancas) ?? 0,
    bebesAssento: inteiro(f.bebesAssento) ?? 0,
    bebesColo: inteiro(f.bebesColo) ?? 0,
  };
}

const DIA_MS = 86_400_000;
const MAXIMO_DE_DIAS_DO_PERIODO = 366;

export type RitmoDoRobo = Pick<Passagens, 'buscasPorRodada'>;

const diaDaSemana = (dia: number) => (new Date(dia).getUTCDay() + 6) % 7;

function idasDoPeriodo(inicio: number, fim: number, passoDias: number, diasSemana: number[], hoje: number): number {
  let idas = 0;
  for (let dia = inicio; dia <= fim; dia += passoDias * DIA_MS) {
    if (dia > hoje && (diasSemana.length === 0 || diasSemana.includes(diaDaSemana(dia)))) idas++;
  }
  return idas;
}

export function combinacoesDoPeriodo(f: Form, hoje: string): number | null {
  const { fim: erroDoFim, passoDias: erroDoPasso, duracaoMin, duracaoMax } = errosDoForm(f);
  const { janela, origem, destino } = paraInput(f);
  if (!janela || erroDoFim || erroDoPasso || duracaoMin || duracaoMax) return null;
  const [inicio, fim, diaDeHoje] = [janela.inicio, janela.fim, hoje].map((iso) => Date.parse(iso));
  if (!(fim - inicio <= MAXIMO_DE_DIAS_DO_PERIODO * DIA_MS)) return null;
  const pares = new Set(origem).size * new Set(destino).size;
  if (pares === 0) return null;
  const [minimo, maximo] = janela.duracao ?? [1, 1];
  if (maximo < minimo) return null;
  const idas = idasDoPeriodo(inicio, fim, janela.passoDias ?? 1, janela.diasSemana ?? [], diaDeHoje);
  return pares * idas * (maximo - minimo + 1);
}

export function descreverCombinacoes(combinacoes: number, robo: RitmoDoRobo | null): string {
  if (combinacoes === 0) return 'Nenhuma ida de amanhã em diante cabe neste período.';
  const quantas = `${combinacoes.toLocaleString('pt-BR')} ${combinacoes === 1 ? 'combinação' : 'combinações'}`;
  if (!robo) return `${quantas}.`;
  if (combinacoes === 1) return `${quantas}; o robô busca em toda rodada.`;
  if (combinacoes <= robo.buscasPorRodada) return `${quantas}; o robô busca todas em cada rodada.`;
  return `${quantas}; o robô sorteia ${robo.buscasPorRodada} delas em cada rodada.`;
}

const MAXIMO_DE_DATAS = 20;
const MAXIMO_DE_PASSAGEIROS = 9;
const DATA_VAZIA: LinhaData = { ida: '', volta: '' };

export const trocarData = (datas: LinhaData[], indice: number, campo: keyof LinhaData, valor: string): LinhaData[] =>
  datas.map((linha, i) => (i === indice ? { ...linha, [campo]: valor } : linha));

export const tirarData = (datas: LinhaData[], indice: number): LinhaData[] => datas.filter((_, i) => i !== indice);

export const incluirData = (datas: LinhaData[]): LinhaData[] => [...datas, { ...DATA_VAZIA }];

export const podeTirarData = (datas: LinhaData[]): boolean => datas.length > 1;

export const podeIncluirData = (datas: LinhaData[]): boolean => datas.length < MAXIMO_DE_DATAS;

export const ordenarDiasDaSemana = (dias: number[]): number[] => [...dias].sort((a, b) => a - b);

export const quantidadesDePassageiros = (minimo: number): string[] =>
  Array.from({ length: MAXIMO_DE_PASSAGEIROS + 1 - minimo }, (_, i) => String(i + minimo));
