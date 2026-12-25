import type { PalavraDoAnuncio } from '../../types/precos';

const contar = (n: number, um: string, varios: string) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`;

export const oQueAPalavraTira = ({ anuncios, precos }: PalavraDoAnuncio) =>
  `tira ${contar(anuncios.length, 'anúncio', 'anúncios')} e ${contar(precos, 'preço', 'preços')}`;

export const mensagemDaPalavraProibida = (palavra: string, precosApagados: number) =>
  `"${palavra}" virou palavra proibida e ${contar(precosApagados, 'preço saiu', 'preços saíram')} do histórico.`;
