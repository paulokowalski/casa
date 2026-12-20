import type { jsPDF as JsPDF } from 'jspdf';
import type { ProximosMeses } from '../financas/proximosMeses';
import {
  CINZA_200,
  CINZA_600,
  CINZA_900,
  LILAS,
  ROSA,
  ROSA_SUAVE,
  VERDE_AGUA,
  VERDE_AGUA_CLARO,
  VERMELHO,
  type Rgb,
} from './coresDoPdf';
import { compacto, passoDoEixo, resumoDosProximos } from './conteudoDoPdfCartao';
import { tituloDaSecao } from './tituloDaSecao';

type MarcaDaLegenda = 'cheio' | 'livre' | 'linha';

const ALTURA_DO_GRAFICO = 54;
const LARGURA_DO_EIXO = 11;
const FOLGA_NO_TOPO = 1.12;
const LARGURA_MAXIMA_DA_BARRA = 10;
const RAIO_DA_BARRA = 1.4;
const QUADRADO_DA_LEGENDA = 2.8;

function semTracejado(doc: JsPDF) {
  doc.setLineDashPattern([], 0);
}

function desenharMarca(doc: JsPDF, cor: Rgb, marca: MarcaDaLegenda, x: number, y: number) {
  if (marca === 'linha') {
    doc.setDrawColor(...cor);
    doc.setLineWidth(0.5);
    doc.setLineDashPattern([1.2, 0.8], 0);
    doc.line(x, y - 1, x + 4, y - 1);
    semTracejado(doc);
    return;
  }
  doc.setFillColor(...cor);
  if (marca === 'cheio') {
    doc.roundedRect(x, y - 2.4, QUADRADO_DA_LEGENDA, QUADRADO_DA_LEGENDA, 0.6, 0.6, 'F');
    return;
  }
  doc.setDrawColor(...VERDE_AGUA);
  doc.setLineWidth(0.2);
  doc.setLineDashPattern([0.6, 0.4], 0);
  doc.roundedRect(x, y - 2.4, QUADRADO_DA_LEGENDA, QUADRADO_DA_LEGENDA, 0.6, 0.6, 'FD');
  semTracejado(doc);
}

function desenharLegenda(doc: JsPDF, p: ProximosMeses, x: number, y: number) {
  const itens: [Rgb, string, MarcaDaLegenda][] = [
    [ROSA, 'Parcelas do mês', 'cheio'],
    ...(p.orcamento
      ? ([
          [VERDE_AGUA_CLARO, 'Livre para compras novas', 'livre'],
          [VERMELHO, 'Orçamento mensal', 'linha'],
        ] satisfies [Rgb, string, MarcaDaLegenda][])
      : []),
  ];
  let lx = x;
  itens.forEach(([cor, texto, marca]) => {
    desenharMarca(doc, cor, marca, lx, y);
    const recuo = marca === 'linha' ? 5.5 : 4.2;
    doc.setFontSize(7.5);
    doc.setTextColor(...CINZA_600);
    doc.text(texto, lx + recuo, y);
    lx += recuo + doc.getTextWidth(texto) + 5;
  });
}

export function desenharProximos(doc: JsPDF, p: ProximosMeses, x: number, y: number, largura: number): number {
  tituloDaSecao(doc, 'Próximos 12 meses no cartão', x, y, LILAS);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...CINZA_600);
  doc.text(resumoDosProximos(p), x, y + 5.5);
  desenharLegenda(doc, p, x, y + 11.5);

  const topo = y + 18;
  const base = topo + ALTURA_DO_GRAFICO;
  const eixoX = x + LARGURA_DO_EIXO;
  const maxDados = Math.max(p.orcamento ?? 0, ...p.pontos.map((pt) => pt.total), 1) * FOLGA_NO_TOPO;
  const passo = passoDoEixo(maxDados);
  const max = Math.ceil(maxDados / passo) * passo;
  const yDe = (v: number) => base - (v / max) * ALTURA_DO_GRAFICO;

  doc.setLineWidth(0.15);
  doc.setFontSize(7);
  for (let v = 0; v <= max + 0.001; v += passo) {
    doc.setDrawColor(...CINZA_200);
    doc.line(eixoX, yDe(v), x + largura, yDe(v));
    doc.setTextColor(...CINZA_600);
    doc.text(compacto(v), eixoX - 2, yDe(v) + 1, { align: 'right' });
  }

  const slot = (largura - LARGURA_DO_EIXO) / p.pontos.length;
  const larguraBarra = Math.min(slot * 0.6, LARGURA_MAXIMA_DA_BARRA);
  p.pontos.forEach((pt, k) => {
    const bx = eixoX + k * slot + (slot - larguraBarra) / 2;
    if (p.orcamento && pt.livre > 0) {
      doc.setFillColor(...VERDE_AGUA_CLARO);
      doc.setDrawColor(...VERDE_AGUA);
      doc.setLineWidth(0.2);
      doc.setLineDashPattern([0.8, 0.5], 0);
      doc.rect(bx, yDe(pt.total + pt.livre), larguraBarra, yDe(pt.total) - yDe(pt.total + pt.livre), 'FD');
      semTracejado(doc);
    }
    if (pt.total > 0) {
      const h = base - yDe(pt.total);
      const raio = Math.min(RAIO_DA_BARRA, h / 2);
      doc.setFillColor(...(k === 0 ? ROSA : ROSA_SUAVE));
      doc.roundedRect(bx, yDe(pt.total), larguraBarra, h, raio, raio, 'F');
      if (h > RAIO_DA_BARRA) doc.rect(bx, base - RAIO_DA_BARRA, larguraBarra, RAIO_DA_BARRA, 'F');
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
    semTracejado(doc);
  }
  doc.setLineWidth(0.2);
  return base + 13;
}
