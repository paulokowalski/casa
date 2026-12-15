// Dados lidos nas etiquetas dos ares da casa (unidade evaporadora e selo do Inmetro).
export interface FichaDoAr {
  modelo: string;
  btu: number;
  aquece: boolean;
  inmetro: { classe: string; kwhMes: number } | null;
  corrente: number | null;
  manual: string;
}

// shortcut: fileId do download da LG (achado pelo código da evaporadora); se a LG trocar o arquivo, o link quebra e precisa ser atualizado
const pdfLg = (fileId: string) => `https://gscs-b2c.lge.com/downloadFile?fileId=${fileId}`;

const FICHAS: Record<string, FichaDoAr> = {
  'climate.ar_condicionado_quarto': {
    modelo: 'LG S4-Q12JA31C',
    btu: 12_000,
    aquece: false,
    inmetro: { classe: 'A', kwhMes: 22.8 },
    corrente: 6,
    manual: pdfLg('RGseEY9yPahx8xAR55IxA'),
  },
  'climate.ar_condicionado': {
    modelo: 'LG S4-W18KLRPA',
    btu: 18_000,
    aquece: true,
    inmetro: { classe: 'A', kwhMes: 34.2 },
    corrente: 7.4,
    manual: pdfLg('uri2F6ixsvEGMzOIvL19RQ'),
  },
  // no HA o ar do filho é o climate.ar_condicionado_2 (os sensores dele são sensor.ar_condicionado_filho_*)
  'climate.ar_condicionado_2': {
    modelo: 'LG S3-Q09AA31F',
    btu: 9_000,
    aquece: false,
    inmetro: null,
    corrente: 5.5,
    manual: 'https://gscs-manual.lge.com/DGZ/MFL71982490/pt-br/main.html',
  },
};

export const fichaDoAr = (aparelho: string): FichaDoAr | null => FICHAS[aparelho] ?? null;

export const resumoDaFicha = (f: FichaDoAr) =>
  [
    `${f.btu.toLocaleString('pt-BR')} BTU`,
    f.aquece ? 'quente e frio' : 'só frio',
    f.inmetro && `Inmetro ${f.inmetro.classe}, ${f.inmetro.kwhMes.toLocaleString('pt-BR')} kWh/mês`,
    f.corrente !== null && `${f.corrente.toLocaleString('pt-BR')} A`,
  ]
    .filter(Boolean)
    .join(' · ');
