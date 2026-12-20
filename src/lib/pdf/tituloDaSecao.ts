import type { jsPDF as JsPDF } from 'jspdf';
import { CINZA_900, ROSA, type Rgb } from './coresDoPdf';

export function tituloDaSecao(doc: JsPDF, texto: string, x: number, y: number, cor: Rgb = ROSA) {
  doc.setFillColor(...cor);
  doc.roundedRect(x, y - 3.6, 1.6, 4.6, 0.8, 0.8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...CINZA_900);
  doc.text(texto, x + 4, y);
}
