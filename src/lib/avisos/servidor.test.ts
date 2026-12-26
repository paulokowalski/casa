import { describe, expect, it } from 'vitest';
import type { InternetAgora, ServidorHost } from '../../types/servidor';
import { avisosInternet, avisosServidor } from './servidor';

const EM_DIA: ServidorHost = {
  versao: 1,
  lidoEm: '2026-12-26T10:00:00-03:00',
  desatualizado: false,
  backup: {
    repositorios: [{ nome: 'local', montado: true, ultimoSnapshot: null, idadeSegundos: 3600, snapshots: 3 }],
    ultimaExecucao: { inicio: null, fim: '2026-12-26T03:00:00-03:00', rodandoAgora: false, sucesso: true, falhas: 0 },
    proximaExecucao: null,
  },
  servicos: [],
  unidadesFalhas: [],
  montagens: {
    discos: [
      { ponto: '/mnt/teste', montado: true, dispositivo: '/dev/sda1', somenteLeitura: false },
      { ponto: '/mnt/teste2', montado: true, dispositivo: '/dev/sdb1', somenteLeitura: false },
    ],
    ultimaRemontagemAutomatica: null,
  },
  alertas: { alertados: [], pendentes: [], verificadoEm: '2026-12-26T09:50:00-03:00' },
  kernel: { eventos24h: 0, ultimos: [] },
  atualizacoes: {
    reinicioNecessario: false,
    reinicioPor: [],
    pacotesPendentes: 0,
    pacotesSeguranca: 0,
    pacotes: [],
  },
  rede: {
    internet: { online: true, latenciaMs: 5 },
    gateway: { ip: '192.0.2.1', latenciaMs: 1 },
    dns: { ok: true, tempoMs: 1 },
    tailscale: null,
  },
  loginsSsh: [],
};

const com = (campos: Partial<ServidorHost>): ServidorHost => ({ ...EM_DIA, ...campos });
const comAlertas = (alertados: string[], pendentes: string[] = []) => ({
  ...EM_DIA.alertas,
  alertados,
  pendentes,
});
const semODisco = (ponto: string) => ({
  ...EM_DIA.montagens,
  discos: EM_DIA.montagens.discos.map((d) => (d.ponto === ponto ? { ...d, montado: false } : d)),
});
const comBackupDe = (horas: number) => ({
  ...EM_DIA.backup,
  repositorios: [{ ...EM_DIA.backup.repositorios[0], idadeSegundos: horas * 3600 }],
});
const falhasDe = (h: ServidorHost) => avisosServidor(h).find((a) => a.id === 'servidor-falhas')?.texto;

describe('avisosServidor', () => {
  it('tudo em dia ou sem a leitura do host não avisa nada', () => {
    expect(avisosServidor(EM_DIA)).toEqual([]);
    expect(avisosServidor(null)).toEqual([]);
  });

  it('alertas confirmados e pendentes viram um aviso que abre a aba Sistema', () => {
    const [aviso] = avisosServidor(com({ alertas: comAlertas(['CPU quente'], ['DNS fora']) }));
    expect(aviso).toMatchObject({
      id: 'servidor-alertas',
      titulo: 'Servidor com 2 alertas',
      texto: 'CPU quente, DNS fora',
      link: '/servidor?aba=sistema',
    });
  });

  it('um alerta não esconde monitor parado, backup que falhou nem atualização de segurança', () => {
    const avisos = avisosServidor(
      com({
        desatualizado: true,
        alertas: comAlertas(['CPU quente']),
        backup: { ...EM_DIA.backup, ultimaExecucao: { ...EM_DIA.backup.ultimaExecucao, sucesso: false } },
        atualizacoes: { ...EM_DIA.atualizacoes, pacotesSeguranca: 2 },
      }),
    );
    expect(avisos.map((a) => a.id)).toEqual(['servidor-alertas', 'servidor-falhas', 'servidor-atualizacoes']);
    expect(avisos[1].texto).toBe('O monitor do servidor parou de enviar dados; o último backup falhou.');
  });

  it('alertas que ninguém verifica há mais de 45 minutos viram falha', () => {
    const parado = { ...EM_DIA.alertas, verificadoEm: '2026-12-26T09:00:00-03:00' };
    expect(falhasDe(com({ alertas: parado }))).toBe('A verificação dos alertas parou.');
    expect(falhasDe(com({ alertas: parado, desatualizado: true }))).toBe(
      'O monitor do servidor parou de enviar dados.',
    );
  });

  describe('backup atrasado que já está nos alertas', () => {
    const repositorio = (nome: string) => ({ ...EM_DIA.backup.repositorios[0], nome, idadeSegundos: 40 * 3600 });
    const falhasCom = (alerta: string, nomes: string[]) =>
      falhasDe(
        com({
          alertas: { ...EM_DIA.alertas, alertados: [alerta] },
          backup: { ...EM_DIA.backup, repositorios: nomes.map(repositorio) },
        }),
      );

    it('o alerta de uma cópia tira só ela, mesmo com o nome escrito de outro jeito', () => {
      const alerta = 'cópia do backup (hd320) não atualiza há mais de 28 h';
      expect(falhasCom(alerta, ['HD 320'])).toBeUndefined();
      expect(falhasCom(alerta, ['HD 320', 'OneDrive'])).toBe('Backup atrasado em OneDrive.');
    });

    it('o alerta de que o backup não roda vale para todas as cópias', () => {
      const alerta = 'backup não roda há mais de 28 h (último: 24/12 03:00)';
      expect(falhasCom(alerta, ['HD 320', 'OneDrive'])).toBeUndefined();
    });

    it('outro alerta de backup não esconde o atraso', () => {
      expect(falhasCom('cópia do backup (OneDrive): nunca concluída', ['HD 320'])).toBe('Backup atrasado em HD 320.');
    });
  });

  it('disco desmontado, backup atrasado e serviço parado entram nas falhas', () => {
    expect(falhasDe(com({ montagens: semODisco('/mnt/teste') }))).toBe('Disco fora do ar ou só leitura: /mnt/teste.');
    expect(falhasDe(com({ backup: comBackupDe(29) }))).toBe('Backup atrasado em local.');
    expect(falhasDe(com({ backup: comBackupDe(28) }))).toBeUndefined();
    expect(falhasDe(com({ unidadesFalhas: ['smbd.service'] }))).toBe('Serviço com falha: smbd.service.');
  });

  it('o mesmo problema que já está nos alertas não aparece duas vezes', () => {
    expect(
      avisosServidor(
        com({
          alertas: comAlertas([
            'disco não montado: /mnt/teste',
            'serviço parado: smbd',
            'backup não roda há mais de 28 h (último: 24/12 03:00)',
          ]),
          montagens: semODisco('/mnt/teste'),
          backup: comBackupDe(40),
          unidadesFalhas: ['smbd.service'],
        }),
      ).map((a) => a.id),
    ).toEqual(['servidor-alertas']);
  });

  it('alerta parecido, de outro disco, serviço ou assunto, não esconde a falha', () => {
    expect(
      falhasDe(
        com({
          alertas: comAlertas([
            'disco não montado: /mnt/teste2',
            'disco quase cheio: /mnt/teste (95%)',
            'serviço parado: smbd-outro',
          ]),
          montagens: semODisco('/mnt/teste'),
          unidadesFalhas: ['smbd.service'],
          backup: comBackupDe(40),
        }),
      ),
    ).toBe('Backup atrasado em local; serviço com falha: smbd.service; disco fora do ar ou só leitura: /mnt/teste.');
  });

  it('disco enchendo em até 60 dias avisa e abre a aba Discos, mesmo sem a leitura do host', () => {
    const midia = { nome: 'Mídia', crescimentoPorDia: 10, diasParaEncher: 45 };
    expect(avisosServidor(null, [midia])).toEqual([
      {
        id: 'servidor-disco-enchendo',
        tom: 'ruim',
        prioridade: 3,
        link: '/servidor?aba=discos',
        titulo: 'Disco enchendo no servidor',
        texto: 'Mídia enche em cerca de 45 dias, no ritmo dos últimos 30 dias.',
      },
    ]);
    expect(avisosServidor(EM_DIA, [{ ...midia, diasParaEncher: 61 }])).toEqual([]);
    expect(avisosServidor(EM_DIA, [midia, { ...midia, nome: 'HD', diasParaEncher: 10 }])[0]).toMatchObject({
      titulo: '2 discos enchendo no servidor',
      texto: 'HD enche em cerca de 10 dias, Mídia enche em cerca de 45 dias, no ritmo dos últimos 30 dias.',
    });
  });
});

describe('avisosInternet', () => {
  it('internet fora do ar abre a aba Internet', () => {
    const agora = { desatualizado: false, online: false } as unknown as InternetAgora;
    expect(avisosInternet(agora, [])[0].link).toBe('/servidor?aba=internet');
  });
});
