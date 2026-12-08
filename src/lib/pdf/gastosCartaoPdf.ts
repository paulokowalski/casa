import type { jsPDF as JsPDF } from 'jspdf';
import type { Parcela } from '../../types/financas';
import type { ProximosMeses } from '../financas/proximosMeses';
import { nomeLegivel, rotuloMesAno } from '../financas/parcelas';
import { MONTHS_PT, formatCurrency, formatDateBR } from '../../utils/format';

export interface DadosPdfCartao {
  ano: string;
  mes: string;
  pessoa: string;
  cartao: string;
  parcelasMes: Parcela[];
  listadas: Parcela[];
  filtroUltimaParcela?: string | null;
  proximos?: ProximosMeses | null;
}

type Rgb = [number, number, number];

/** As cores do sistema (tokens corDoAssunto), com texto escuro por cima. Finanças é o rosa. */
const ROSA: Rgb = [255, 92, 154];
const AMBAR: Rgb = [255, 176, 32];
const VERDE_AGUA: Rgb = [46, 211, 183];
const LILAS: Rgb = [169, 139, 255];

const FUNDO_ESCURO: Rgb = [27, 25, 40];
const TINTA: Rgb = [23, 23, 28];
const CINZA_900: Rgb = [16, 24, 40];
const CINZA_600: Rgb = [71, 84, 103];
const CINZA_400: Rgb = [165, 162, 181];
const CINZA_200: Rgb = [234, 236, 240];
const LINHA_PAR: Rgb = [250, 248, 252];
const ROSA_CLARO: Rgb = [255, 228, 238];
const AMBAR_CLARO: Rgb = [255, 244, 222];
const VERDE_AGUA_CLARO: Rgb = [214, 247, 240];
const VERMELHO: Rgb = [217, 45, 32];
/** Versões escuras para texto sobre branco (contraste de leitura). */
const VERDE_AGUA_TEXTO: Rgb = [12, 122, 104];
const LILAS_TEXTO: Rgb = [98, 70, 200];
const AMBAR_TEXTO: Rgb = [150, 92, 0];

const dir = (t: string) => ({ content: t, styles: { halign: 'right' as const } });
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const valor = (p: Parcela) => Number(p.valorParcela) || 0;
const soma = (ps: Parcela[]) => ps.reduce((a, p) => a + valor(p), 0);
const rotuloCartao = (c: string) => (c && c.toUpperCase() !== 'TODOS' ? c : 'Todos');
const ehUltima = (p: Parcela) => p.numeroTotalParcela > 1 && p.numeroParcela === p.numeroTotalParcela;
const compacto = (v: number) =>
  Math.abs(v) >= 1000 ? `${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}k` : String(Math.round(v));

function passoDoEixo(max: number): number {
  const passos = [100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 25000, 50000];
  return passos.find((p) => max / p <= 5) ?? Math.ceil(max / 5);
}

function titulo(doc: JsPDF, texto: string, x: number, y: number, cor: Rgb = ROSA) {
  doc.setFillColor(...cor);
  doc.roundedRect(x, y - 3.6, 1.6, 4.6, 0.8, 0.8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...CINZA_900);
  doc.text(texto, x + 4, y);
}

function desenharProximos(doc: JsPDF, p: ProximosMeses, x: number, y: number, largura: number): number {
  titulo(doc, 'Próximos 12 meses no cartão', x, y, LILAS);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...CINZA_600);
  const livreDe =
    p.livreDeParcelasIdx === null
      ? 'sem parcelas futuras'
      : p.continuaDepois
        ? `ainda há parcelas após ${rotuloMesAno(p.pontos.at(-1)!.idx)}`
        : `cartão livre de parcelas a partir de ${rotuloMesAno(p.livreDeParcelasIdx)}`;
  doc.text(
    `Parcelas já assumidas: ${formatCurrency(p.comprometido)} em 12 meses   ·   média de ${formatCurrency(p.media)}/mês   ·   ${livreDe}`,
    x,
    y + 5.5,
  );

  let lx = x;
  const ly = y + 11.5;
  const item = (cor: Rgb, texto: string, tipo: 'cheio' | 'livre' | 'linha' = 'cheio') => {
    if (tipo === 'linha') {
      doc.setDrawColor(...cor);
      doc.setLineWidth(0.5);
      doc.setLineDashPattern([1.2, 0.8], 0);
      doc.line(lx, ly - 1, lx + 4, ly - 1);
      doc.setLineDashPattern([], 0);
    } else {
      doc.setFillColor(...cor);
      if (tipo === 'livre') {
        doc.setDrawColor(...VERDE_AGUA);
        doc.setLineWidth(0.2);
        doc.setLineDashPattern([0.6, 0.4], 0);
        doc.roundedRect(lx, ly - 2.4, 2.8, 2.8, 0.6, 0.6, 'FD');
        doc.setLineDashPattern([], 0);
      } else doc.roundedRect(lx, ly - 2.4, 2.8, 2.8, 0.6, 0.6, 'F');
    }
    doc.setFontSize(7.5);
    doc.setTextColor(...CINZA_600);
    doc.text(texto, lx + (tipo === 'linha' ? 5.5 : 4.2), ly);
    lx += (tipo === 'linha' ? 5.5 : 4.2) + doc.getTextWidth(texto) + 5;
  };
  item(ROSA, 'Parcelas do mês');
  if (p.orcamento) {
    item(VERDE_AGUA_CLARO, 'Livre para compras novas', 'livre');
    item(VERMELHO, 'Orçamento mensal', 'linha');
  }

  const topo = y + 18;
  const altura = 54;
  const base = topo + altura;
  const eixoX = x + 11;
  const larguraGrafico = largura - 11;
  const maxDados = Math.max(p.orcamento ?? 0, ...p.pontos.map((pt) => pt.total), 1) * 1.12;
  const passo = passoDoEixo(maxDados);
  const max = Math.ceil(maxDados / passo) * passo;
  const yDe = (v: number) => base - (v / max) * altura;

  doc.setLineWidth(0.15);
  doc.setFontSize(7);
  for (let v = 0; v <= max + 0.001; v += passo) {
    doc.setDrawColor(...CINZA_200);
    doc.line(eixoX, yDe(v), x + largura, yDe(v));
    doc.setTextColor(...CINZA_600);
    doc.text(compacto(v), eixoX - 2, yDe(v) + 1, { align: 'right' });
  }

  const slot = larguraGrafico / p.pontos.length;
  const larguraBarra = Math.min(slot * 0.6, 10);
  p.pontos.forEach((pt, k) => {
    const bx = eixoX + k * slot + (slot - larguraBarra) / 2;
    if (p.orcamento && pt.livre > 0) {
      doc.setFillColor(...VERDE_AGUA_CLARO);
      doc.setDrawColor(...VERDE_AGUA);
      doc.setLineWidth(0.2);
      doc.setLineDashPattern([0.8, 0.5], 0);
      doc.rect(bx, yDe(pt.total + pt.livre), larguraBarra, yDe(pt.total) - yDe(pt.total + pt.livre), 'FD');
      doc.setLineDashPattern([], 0);
    }
    if (pt.total > 0) {
      const h = base - yDe(pt.total);
      doc.setFillColor(...(k === 0 ? ROSA : ([255, 150, 190] as Rgb)));
      doc.roundedRect(bx, yDe(pt.total), larguraBarra, h, Math.min(1.4, h / 2), Math.min(1.4, h / 2), 'F');
      if (h > 1.4) doc.rect(bx, base - 1.4, larguraBarra, 1.4, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.8);
      doc.setTextColor(...CINZA_900);
      doc.text(compacto(pt.total), bx + larguraBarra / 2, yDe(pt.total) - 1.2, { align: 'center' });
      doc.setFont('helvetica', 'normal');
    }
    doc.setFontSize(7);
    doc.setTextColor(...CINZA_600);
    doc.text(pt.rotulo, bx + larguraBarra / 2, base + 4, { align: 'center' });
  });

  if (p.orcamento) {
    doc.setDrawColor(...VERMELHO);
    doc.setLineWidth(0.4);
    doc.setLineDashPattern([1.5, 1], 0);
    doc.line(eixoX, yDe(p.orcamento), x + largura, yDe(p.orcamento));
    doc.setLineDashPattern([], 0);
  }
  doc.setLineWidth(0.2);
  return base + 13;
}

export async function exportarGastosCartaoPdf(d: DadosPdfCartao): Promise<void> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);

  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const larg = doc.internal.pageSize.getWidth();
  const margem = 14;
  const util = larg - margem * 2;
  const nomeMes = MONTHS_PT[Number(d.mes) - 1] ?? d.mes;
  const agora = new Date();

  // Cabeçalho escuro, como o menu do sistema, com a faixa rosa de Finanças.
  doc.setFillColor(...FUNDO_ESCURO);
  doc.rect(0, 0, larg, 36, 'F');
  doc.setFillColor(...ROSA);
  doc.rect(0, 36, larg, 1.6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  const etiqueta = 'FINANÇAS  ·  GESTÃO DE CARTÃO';
  const larguraEtiqueta = doc.getTextWidth(etiqueta) + 6;
  doc.roundedRect(margem, 7.5, larguraEtiqueta, 5.4, 2.7, 2.7, 'F');
  doc.setTextColor(...TINTA);
  doc.text(etiqueta, margem + 3, 11.3);
  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text('Gastos no cartão', margem, 23);
  doc.setTextColor(...ROSA);
  doc.text(`${nomeMes} de ${d.ano}`, larg - margem, 23, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...CINZA_400);
  doc.text(
    `Pessoa: ${d.pessoa}   ·   Cartão: ${rotuloCartao(d.cartao)}   ·   Gerado em ${agora.toLocaleDateString('pt-BR')} às ${agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`,
    margem,
    30.5,
  );

  // Indicadores em cartões coloridos.
  const aVista = d.parcelasMes.filter((p) => p.numeroTotalParcela === 1);
  const parceladas = d.parcelasMes.filter((p) => p.numeroTotalParcela > 1);
  const ultimas = parceladas.filter(ehUltima);
  const cards: [string, string, string, Rgb][] = [
    [
      'Total gasto no mês',
      formatCurrency(soma(d.parcelasMes)),
      plural(d.parcelasMes.length, 'lançamento', 'lançamentos'),
      ROSA,
    ],
    ['À vista', formatCurrency(soma(aVista)), plural(aVista.length, 'compra', 'compras'), VERDE_AGUA],
    ['Parcelado', formatCurrency(soma(parceladas)), plural(parceladas.length, 'parcela', 'parcelas'), LILAS],
    [
      'Terminam este mês',
      formatCurrency(soma(ultimas)),
      plural(ultimas.length, 'parcelamento', 'parcelamentos'),
      AMBAR,
    ],
  ];
  const gap = 4;
  const w = (util - gap * 3) / 4;
  const topoCards = 45;
  cards.forEach(([rotulo, v, rodape, cor], i) => {
    const x = margem + i * (w + gap);
    doc.setFillColor(...cor);
    doc.roundedRect(x, topoCards, w, 25, 3, 3, 'F');
    doc.setFillColor(255, 255, 255);
    doc.setGState(doc.GState({ opacity: 0.22 }));
    doc.circle(x + w - 2, topoCards + 2, 7, 'F');
    doc.setGState(doc.GState({ opacity: 1 }));
    doc.setTextColor(...TINTA);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(rotulo.toUpperCase(), x + 4, topoCards + 6.5);
    doc.setFontSize(i === 0 ? 14 : 12.5);
    doc.text(v, x + 4, topoCards + 15);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(rodape, x + 4, topoCards + 21);
  });

  let y = topoCards + 25 + 12;

  if (d.proximos && d.proximos.comprometido > 0) {
    y = desenharProximos(doc, d.proximos, margem, y, util);
  }

  const alturaPagina = doc.internal.pageSize.getHeight();
  if (y > alturaPagina - 50) {
    doc.addPage();
    y = 20;
  }
  titulo(doc, 'Compras do mês', margem, y);
  if (d.filtroUltimaParcela) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...CINZA_600);
    doc.text(`Filtro aplicado: ${d.filtroUltimaParcela}`, margem + 44, y);
  }
  doc.setFontSize(7.5);
  doc.setTextColor(...AMBAR_TEXTO);
  doc.text('Linhas em âmbar: última parcela', larg - margem, y, { align: 'right' });

  const linhas = [...d.listadas].sort(
    (a, b) => a.dataCompra.localeCompare(b.dataCompra) || a.nomeCompra.localeCompare(b.nomeCompra),
  );
  autoTable(doc, {
    startY: y + 3.5,
    margin: { left: margem, right: margem, bottom: 18, top: 16 },
    head: [
      [
        'Data',
        'Descrição',
        { content: 'Parcela', styles: { halign: 'center' } },
        dir('Valor da parcela'),
        dir('Valor total'),
      ],
    ],
    body: linhas.map((p) => [
      formatDateBR(p.dataCompra),
      nomeLegivel(p.nomeCompra),
      p.numeroTotalParcela > 1 ? `${p.numeroParcela}/${p.numeroTotalParcela}` : 'À vista',
      formatCurrency(valor(p)),
      formatCurrency(Number(p.valorTotal) || 0),
    ]),
    foot: [['', plural(linhas.length, 'lançamento', 'lançamentos'), 'Total', dir(formatCurrency(soma(linhas))), '']],
    theme: 'plain',
    styles: {
      fontSize: 8.5,
      cellPadding: { top: 2.2, bottom: 2.2, left: 2.5, right: 2.5 },
      textColor: CINZA_900,
      overflow: 'linebreak',
      lineColor: CINZA_200,
      lineWidth: { bottom: 0.15 },
    },
    headStyles: { fillColor: FUNDO_ESCURO, textColor: 255, fontStyle: 'bold', lineWidth: 0 },
    footStyles: { fillColor: ROSA_CLARO, textColor: CINZA_900, fontStyle: 'bold', lineWidth: 0 },
    alternateRowStyles: { fillColor: LINHA_PAR },
    columnStyles: {
      0: { cellWidth: 22, textColor: CINZA_600 },
      1: { cellWidth: 'auto' },
      2: { cellWidth: 20, halign: 'center', fontStyle: 'bold' },
      3: { cellWidth: 32, halign: 'right', fontStyle: 'bold' },
      4: { cellWidth: 32, halign: 'right', textColor: CINZA_600 },
    },
    didParseCell: (c) => {
      if (c.section !== 'body') return;
      const p = linhas[c.row.index];
      if (!p) return;
      if (ehUltima(p)) c.cell.styles.fillColor = AMBAR_CLARO;
      if (c.column.index === 2)
        c.cell.styles.textColor =
          p.numeroTotalParcela > 1 ? (ehUltima(p) ? AMBAR_TEXTO : LILAS_TEXTO) : VERDE_AGUA_TEXTO;
    },
  });

  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    const alt = doc.internal.pageSize.getHeight();
    doc.setDrawColor(...ROSA);
    doc.setLineWidth(0.6);
    doc.line(margem, alt - 12, larg - margem, alt - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...CINZA_600);
    doc.text('Kowalski House · Gestão de Cartão', margem, alt - 7.5);
    doc.text(`Página ${i} de ${total}`, larg - margem, alt - 7.5, { align: 'right' });
  }

  const arquivo = `gastos-cartao-${d.ano}-${String(d.mes).padStart(2, '0')}-${d.pessoa}`
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9-]+/g, '-');
  doc.save(`${arquivo}.pdf`);
}
