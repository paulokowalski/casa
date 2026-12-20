import type { jsPDF as JsPDF } from 'jspdf';
import type { UserOptions } from 'jspdf-autotable';
import type { Parcela } from '../../types/financas';
import type { ProximosMeses } from '../financas/proximosMeses';
import { ordenarPorDataCompra } from '../financas/parcelas';
import { ehUltimaParcela } from '../financas/transacoes';
import { MONTHS_PT, formatCurrency } from '../../utils/format';
import {
  AMBAR_CLARO,
  AMBAR_TEXTO,
  BRANCO,
  CINZA_200,
  CINZA_400,
  CINZA_600,
  CINZA_900,
  FUNDO_ESCURO,
  LINHA_PAR,
  ROSA,
  ROSA_CLARO,
  TINTA,
} from './coresDoPdf';
import {
  corDaColunaParcela,
  indicadoresDoMes,
  linhaDaCompra,
  nomeDoArquivo,
  plural,
  somaDasParcelas,
  subtitulo,
} from './conteudoDoPdfCartao';
import { desenharProximos } from './graficoDosProximos';
import { tituloDaSecao } from './tituloDaSecao';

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

const MARGEM = 14;
const ALTURA_DO_CABECALHO = 36;
const TOPO_DOS_INDICADORES = 45;
const ALTURA_DO_INDICADOR = 25;
const ESPACO_ENTRE_INDICADORES = 4;
const ESPACO_MINIMO_PARA_A_TABELA = 50;
const TOPO_DA_PAGINA_NOVA = 20;
const COLUNA_DA_PARCELA = 2;

const direita = (texto: string) => ({ content: texto, styles: { halign: 'right' as const } });

function desenharCabecalho(doc: JsPDF, d: DadosPdfCartao, largura: number) {
  doc.setFillColor(...FUNDO_ESCURO);
  doc.rect(0, 0, largura, ALTURA_DO_CABECALHO, 'F');
  doc.setFillColor(...ROSA);
  doc.rect(0, ALTURA_DO_CABECALHO, largura, 1.6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  const etiqueta = 'FINANÇAS  ·  GESTÃO DE CARTÃO';
  doc.roundedRect(MARGEM, 7.5, doc.getTextWidth(etiqueta) + 6, 5.4, 2.7, 2.7, 'F');
  doc.setTextColor(...TINTA);
  doc.text(etiqueta, MARGEM + 3, 11.3);
  doc.setFontSize(20);
  doc.setTextColor(...BRANCO);
  doc.text('Gastos no cartão', MARGEM, 23);
  doc.setTextColor(...ROSA);
  doc.text(`${MONTHS_PT[Number(d.mes) - 1] ?? d.mes} de ${d.ano}`, largura - MARGEM, 23, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...CINZA_400);
  doc.text(subtitulo(d.pessoa, d.cartao, new Date()), MARGEM, 30.5);
}

function desenharIndicadores(doc: JsPDF, parcelas: Parcela[], util: number) {
  const largura = (util - ESPACO_ENTRE_INDICADORES * 3) / 4;
  indicadoresDoMes(parcelas).forEach(({ rotulo, valor, rodape, cor }, i) => {
    const x = MARGEM + i * (largura + ESPACO_ENTRE_INDICADORES);
    const topo = TOPO_DOS_INDICADORES;
    doc.setFillColor(...cor);
    doc.roundedRect(x, topo, largura, ALTURA_DO_INDICADOR, 3, 3, 'F');
    doc.setFillColor(...BRANCO);
    doc.setGState(doc.GState({ opacity: 0.22 }));
    doc.circle(x + largura - 2, topo + 2, 7, 'F');
    doc.setGState(doc.GState({ opacity: 1 }));
    doc.setTextColor(...TINTA);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(rotulo.toUpperCase(), x + 4, topo + 6.5);
    doc.setFontSize(i === 0 ? 14 : 12.5);
    doc.text(valor, x + 4, topo + 15);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(rodape, x + 4, topo + 21);
  });
}

function desenharTituloDaTabela(doc: JsPDF, filtro: string | null | undefined, y: number, largura: number) {
  tituloDaSecao(doc, 'Compras do mês', MARGEM, y);
  if (filtro) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...CINZA_600);
    doc.text(`Filtro aplicado: ${filtro}`, MARGEM + 44, y);
  }
  doc.setFontSize(7.5);
  doc.setTextColor(...AMBAR_TEXTO);
  doc.text('Linhas em âmbar: última parcela', largura - MARGEM, y, { align: 'right' });
}

function opcoesDaTabela(linhas: Parcela[], inicio: number): UserOptions {
  return {
    startY: inicio,
    margin: { left: MARGEM, right: MARGEM, bottom: 18, top: 16 },
    head: [
      [
        'Data',
        'Descrição',
        { content: 'Parcela', styles: { halign: 'center' } },
        direita('Valor da parcela'),
        direita('Valor total'),
      ],
    ],
    body: linhas.map(linhaDaCompra),
    foot: [
      [
        '',
        plural(linhas.length, 'lançamento', 'lançamentos'),
        'Total',
        direita(formatCurrency(somaDasParcelas(linhas))),
        '',
      ],
    ],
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
      if (ehUltimaParcela(p)) c.cell.styles.fillColor = AMBAR_CLARO;
      if (c.column.index === COLUNA_DA_PARCELA) c.cell.styles.textColor = corDaColunaParcela(p);
    },
  };
}

function desenharRodapes(doc: JsPDF, largura: number) {
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    const altura = doc.internal.pageSize.getHeight();
    doc.setDrawColor(...ROSA);
    doc.setLineWidth(0.6);
    doc.line(MARGEM, altura - 12, largura - MARGEM, altura - 12);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...CINZA_600);
    doc.text('Kowalski House · Gestão de Cartão', MARGEM, altura - 7.5);
    doc.text(`Página ${i} de ${total}`, largura - MARGEM, altura - 7.5, { align: 'right' });
  }
}

export async function exportarGastosCartaoPdf(d: DadosPdfCartao): Promise<void> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);

  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const largura = doc.internal.pageSize.getWidth();
  const util = largura - MARGEM * 2;

  desenharCabecalho(doc, d, largura);
  desenharIndicadores(doc, d.parcelasMes, util);

  let y = TOPO_DOS_INDICADORES + ALTURA_DO_INDICADOR + 12;
  if (d.proximos && d.proximos.comprometido > 0) y = desenharProximos(doc, d.proximos, MARGEM, y, util);
  if (y > doc.internal.pageSize.getHeight() - ESPACO_MINIMO_PARA_A_TABELA) {
    doc.addPage();
    y = TOPO_DA_PAGINA_NOVA;
  }

  desenharTituloDaTabela(doc, d.filtroUltimaParcela, y, largura);
  autoTable(doc, opcoesDaTabela(ordenarPorDataCompra(d.listadas), y + 3.5));
  desenharRodapes(doc, largura);

  doc.save(`${nomeDoArquivo(d.ano, d.mes, d.pessoa)}.pdf`);
}
