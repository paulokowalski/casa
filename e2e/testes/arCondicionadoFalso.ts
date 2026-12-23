import type { Page } from '@playwright/test';

export const arFalso = (extra: Record<string, unknown> = {}) => ({
  aparelho: 'climate.e2e_falso',
  nome: 'Falso E2E',
  modo: 'cool',
  ligado: true,
  ajustado: 24,
  ambiente: 25,
  filtro: null,
  esforco: 'MEDIO',
  recebidoEm: '2026-12-14T15:00:00',
  desatualizado: false,
  desde: '2026-12-14T14:00:00',
  desdeAntes: false,
  minutosLigadoHoje: 60,
  minutosNoMaximo: 0,
  minutosSemConexao: 0,
  potencia: 800,
  kwhHoje: 0.8,
  potenciaNominal: null,
  referencia: null,
  desligaEm: null,
  naoDesligouEm: null,
  limiteLigadoHoras: null,
  ...extra,
});

export const agoraFalso = (page: Page, aparelhos: unknown[], alertas: unknown[] = []) =>
  page.route(/\/casa-api\/v1\/ar-condicionado$/, (route) => route.fulfill({ json: { aparelhos, alertas } }));

export const tarifaDeUmReal = (page: Page) =>
  page.route(/\/v1\/geracao-solar\/tarifa$/, (route) => route.fulfill({ json: { reaisPorKwh: 1 } }));

export const diaMedido = (data: string, aparelho: string, kwh: number | null, minutosLigado = 60) => ({
  data,
  aparelho,
  nome: aparelho,
  minutosLigado,
  minutosNoMaximo: 2,
  minutosComDados: 1440,
  menorAjustado: 23,
  maiorAmbiente: 26,
  kwh,
  minutosSemPotencia: 0,
});

export const pontoDoDia = (horario: string, potencia: number | null) => ({
  horario,
  potencia,
  ligado: 1,
  ajustado: 23,
  ambiente: 25,
});

type Resumo = ReturnType<typeof diaMedido>;
type Ponto = ReturnType<typeof pontoDoDia>;

export const aparelhoNoDia = (
  resumo: Resumo,
  pontos: Ponto[],
  noMaximo: { inicio: string; fim: string; minutos: number }[] = [],
) => ({ resumo, pontos, noMaximo });

export async function diaFalso(page: Page, aparelhosDe: (data: string) => ReturnType<typeof aparelhoNoDia>[]) {
  const datas: string[] = [];
  await page.route(/\/casa-api\/v1\/ar-condicionado\/dia\?/, (route) => {
    const data = new URL(route.request().url()).searchParams.get('data') ?? '';
    datas.push(data);
    return route.fulfill({ json: { data, aparelhos: aparelhosDe(data) } });
  });
  return datas;
}

export const ROTA_DO_SOL = /\/casa-api\/v1\/ar-condicionado\/sol\?/;

export async function solFalso(page: Page, comSol: { aparelho: string; kwh: number; kwhComSol: number }[]) {
  const pedidos: string[] = [];
  await page.route(ROTA_DO_SOL, (route) => {
    const parametros = new URL(route.request().url()).searchParams;
    pedidos.push(`${parametros.get('de')}..${parametros.get('ate')}`);
    return route.fulfill({ json: comSol });
  });
  return pedidos;
}

export async function diasFalsos(page: Page, medidos: Resumo[]) {
  const pedidos: string[] = [];
  await page.route(/\/casa-api\/v1\/ar-condicionado\/dias\?/, (route) => {
    const parametros = new URL(route.request().url()).searchParams;
    const de = parametros.get('de') ?? '';
    const ate = parametros.get('ate') ?? '';
    pedidos.push(`${de}..${ate}`);
    return route.fulfill({ json: medidos.filter((d) => d.data >= de && d.data <= ate) });
  });
  return pedidos;
}
