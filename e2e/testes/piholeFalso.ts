import type { Page, Request } from '@playwright/test';

/** Pedidos que a tela mandou ao Pi-hole falso (método, caminho, parâmetros e corpo). */
export interface PedidoPihole {
  metodo: string;
  caminho: string;
  parametros: URLSearchParams;
  corpo: unknown;
}

const minutosAtras = (min: number) => new Date(Date.now() - min * 60_000).toISOString();

function historico() {
  return Array.from({ length: 144 }, (_, i) => {
    const total = 300 + Math.round(200 * Math.sin(i / 12) ** 2);
    return {
      hora: minutosAtras((143 - i) * 10),
      total,
      bloqueadas: Math.round(total * 0.18),
      doCache: Math.round(total * 0.4),
      encaminhadas: Math.round(total * 0.42),
    };
  });
}

const RESUMO = {
  bloqueio: { estado: 'LIGADO', segundosRestantes: null },
  consultas: {
    total: 48210,
    bloqueadas: 8650,
    pctBloqueadas: 17.9,
    dominiosUnicos: 2140,
    encaminhadas: 20110,
    doCache: 19450,
    porSegundo: 0.6,
  },
  clientes: { ativos: 9, total: 14 },
  listaDeBloqueio: { dominios: 152340, atualizadaEm: minutosAtras(60 * 30) },
  servidoresDns: [
    { nome: 'one.one.one.one', ip: '1.1.1.1', porta: 53, consultas: 12000, tempoMs: 14.2 },
    { nome: 'dns.google', ip: '8.8.8.8', porta: 53, consultas: 8110, tempoMs: 21.7 },
    { nome: 'cache', ip: 'cache', porta: null, consultas: 19450, tempoMs: null },
  ],
  tipos: { A: 26000, AAAA: 15000, HTTPS: 6000, PTR: 1210 },
  situacoes: { FORWARDED: 20110, CACHE: 19450, GRAVITY: 8400, DENYLIST: 250 },
  historico: historico(),
};

const RANKING = {
  dominios: [
    { nome: 'exemplo-video.test', ip: null, consultas: 5100 },
    { nome: 'exemplo-mensagens.test', ip: null, consultas: 3300 },
    { nome: 'atualizacoes.exemplo.test', ip: null, consultas: 1200 },
  ],
  bloqueados: [
    { nome: 'anuncios.exemplo.test', ip: null, consultas: 2400 },
    { nome: 'rastreador.exemplo.test', ip: null, consultas: 1900 },
  ],
  clientes: [
    { nome: 'televisao', ip: '192.168.1.20', consultas: 14000 },
    { nome: 'notebook', ip: '192.168.1.21', consultas: 9000 },
  ],
};

/** Registro falso com 45 consultas, entregues na página pedida (inicio e quantidade). */
function consultas(parametros: URLSearchParams) {
  const dominio = parametros.get('dominio') ?? 'exemplo-video.test';
  const total = 45;
  const inicio = Number(parametros.get('inicio') ?? 0);
  const quantidade = Number(parametros.get('quantidade') ?? 20);
  const lista = Array.from({ length: Math.max(0, Math.min(quantidade, total - inicio)) }, (_, i) => {
    const n = inicio + i;
    return {
      id: 1000 - n,
      hora: minutosAtras(n),
      tipo: 'A',
      dominio,
      cname: null,
      situacao: n % 3 === 1 ? 'GRAVITY' : 'FORWARDED',
      bloqueada: n % 3 === 1,
      clienteIp: '192.168.1.20',
      clienteNome: 'televisao',
      resposta: 'IP',
      respostaMs: 12.5,
      servidorDns: '1.1.1.1#53',
    };
  });
  return { consultas: lista, cursor: 1000, total: 48210, filtradas: total };
}

const DOMINIOS = [
  {
    id: 1,
    dominio: 'loja.exemplo.test',
    tipo: 'PERMITIDO',
    forma: 'EXATO',
    comentario: 'site de compras',
    ativo: true,
    grupos: [0],
    adicionadoEm: minutosAtras(60 * 24 * 3),
    alteradoEm: null,
  },
];

const LISTAS = [
  {
    id: 1,
    endereco: 'https://listas.exemplo.test/hosts.txt',
    tipo: 'BLOQUEIO',
    comentario: 'lista padrão',
    ativa: true,
    grupos: [0],
    dominios: 152340,
    dominiosInvalidos: 0,
    situacao: 'SEM_MUDANCA',
    adicionadaEm: minutosAtras(60 * 24 * 30),
    baixadaEm: minutosAtras(60 * 30),
  },
];

const APARELHOS = [
  {
    id: 1,
    mac: '00:11:22:33:44:55',
    fabricante: 'Fabricante Exemplo',
    interfaceDeRede: 'eth0',
    vistoPrimeiro: minutosAtras(60 * 24 * 60),
    ultimaConsulta: minutosAtras(2),
    consultas: 14000,
    enderecos: [{ ip: '192.168.1.20', nome: 'televisao', vistoEm: minutosAtras(2) }],
  },
];

const SISTEMA = {
  versoes: [
    { componente: 'Core', instalada: 'v6.6', disponivel: 'v6.7', temAtualizacao: true },
    { componente: 'Web', instalada: 'v6.6.1', disponivel: 'v6.6.1', temAtualizacao: false },
    { componente: 'FTL', instalada: 'v6.9', disponivel: 'v6.9', temAtualizacao: false },
  ],
  uso: {
    ligadoSegundos: 864000,
    memoriaPct: 41.2,
    cpuPct: 6.5,
    carga: [0.5, 0.4, 0.3],
    ftlMemoriaPct: 1.1,
    ftlCpuPct: 0.4,
    temperatura: 48,
  },
  mensagens: [{ id: 3, em: minutosAtras(90), tipo: 'LOAD', texto: 'Carga alta por alguns minutos' }],
  banco: { tamanhoBytes: 52_428_800, consultas: 1_250_000, desde: minutosAtras(60 * 24 * 90) },
  nivelDePrivacidade: 0,
};

/** O que o Pi-hole falso guarda entre os pedidos, como o de verdade. */
interface Estado {
  bloqueio: { estado: string; segundosRestantes: number | null };
}

function responder(
  estado: Estado,
  metodo: string,
  caminho: string,
  parametros: URLSearchParams,
  corpo: unknown,
): [number, unknown] {
  const rota = `${metodo} ${caminho}`;
  if (rota === 'GET resumo') return [200, { ...RESUMO, bloqueio: estado.bloqueio }];
  if (rota === 'GET ranking') return [200, RANKING];
  if (rota === 'GET consultas') return [200, consultas(parametros)];
  if (rota === 'GET dominios') return [200, DOMINIOS];
  if (rota === 'GET listas') return [200, LISTAS];
  if (rota === 'GET aparelhos') return [200, APARELHOS];
  if (rota === 'GET sistema') return [200, SISTEMA];
  if (rota === 'PUT bloqueio') {
    const { ligado, segundos } = corpo as { ligado: boolean; segundos: number | null };
    estado.bloqueio = { estado: ligado ? 'LIGADO' : 'DESLIGADO', segundosRestantes: ligado ? null : segundos };
    return [200, estado.bloqueio];
  }
  if (rota === 'POST dominios') {
    const novo = corpo as { dominio: string; tipo: string; forma: string };
    return [201, { id: 99, ...novo, comentario: null, ativo: true, grupos: [0], adicionadoEm: null, alteradoEm: null }];
  }
  return [404, { mensagem: 'Não encontrado no Pi-hole falso' }];
}

/** Responde as rotas /v1/servidor/pihole/* no navegador com dados fictícios e guarda o que a tela pediu. */
export async function simularPihole(page: Page): Promise<PedidoPihole[]> {
  const pedidos: PedidoPihole[] = [];
  const estado: Estado = { bloqueio: { ...RESUMO.bloqueio } };
  await page.route(/\/v1\/servidor\/pihole\//, async (route) => {
    const req: Request = route.request();
    const url = new URL(req.url());
    const caminho = url.pathname.replace(/^.*\/v1\/servidor\/pihole\//, '');
    const corpo = req.postData() ? (req.postDataJSON() as unknown) : null;
    pedidos.push({ metodo: req.method(), caminho, parametros: url.searchParams, corpo });
    const [status, json] = responder(estado, req.method(), caminho, url.searchParams, corpo);
    await route.fulfill({ status, json });
  });
  return pedidos;
}
