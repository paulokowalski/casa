import { useEffect, useMemo, useState } from 'react';
import { useUsuario } from '../contexts/AuthContext';
import { servidorService } from '../services/servidor';
import { passagensService } from '../services/passagens';
import { precosService } from '../services/precos';
import { crescimentoApi } from '../services/crescimento';
import { agendaService } from '../services/agenda';
import { arCondicionadoService } from '../services/arCondicionado';
import { geracaoSolarService } from '../services/geracaoSolar';
import { veiculosService } from '../services/veiculos';
import type { ArAgora } from '../types/arCondicionado';
import type { SaudeSolar } from '../types/geracaoSolar';
import type { EstadoGoogle, ItemAgenda } from '../types/agenda';
import type { InternetAgora, PrevisaoDeDisco, ServidorHost, TesteVelocidade } from '../types/servidor';
import type { Passagens } from '../types/passagens';
import type { PainelPrecos } from '../types/precos';
import type { Veiculo } from '../types/veiculos';
import type { FinancasHome } from './useFinancasHome';
import {
  DIAS_AGENDA_A_FRENTE,
  DIAS_AGENDA_ATRAS,
  avisosAgenda,
  avisosAr,
  avisosSolar,
  avisosCarros,
  avisosCrescimento,
  avisosFinancas,
  avisosGoogle,
  avisosInternet,
  avisosPassagens,
  avisosPrecos,
  avisosServidor,
  ordenarAvisos,
  type CriancaDoAviso,
} from '../lib/avisos';
import { dateToISO, diasAtras } from '../utils/format';
import type { InsightDia } from '../types/avisos';

interface Fontes {
  host: ServidorHost | null;
  previsoes: PrevisaoDeDisco[];
  internet: InternetAgora | null;
  testes: TesteVelocidade[];
  passagens: Passagens | null;
  precos: PainelPrecos | null;
  ar: ArAgora | null;
  solar: SaudeSolar | null;
  carros: Veiculo[];
  criancas: CriancaDoAviso[];
  agenda: ItemAgenda[];
  google: EstadoGoogle | null;
}

const VAZIO: Fontes = {
  host: null,
  previsoes: [],
  internet: null,
  testes: [],
  passagens: null,
  precos: null,
  ar: null,
  solar: null,
  carros: [],
  criancas: [],
  agenda: [],
  google: null,
};
const DIAS_INTERNET = 14;
const DIAS_PAINEL_ROBOS = 7;

const ou = <T>(p: Promise<T>, padrao: T) => p.catch(() => padrao);

async function criancasComResumo(): Promise<Fontes['criancas']> {
  const familias = await crescimentoApi.familias();
  const criancas = (await Promise.all(familias.map((f) => crescimentoApi.criancas(f.id)))).flat();
  const resumos = await Promise.all(
    criancas.map((c) =>
      ou(
        Promise.all([crescimentoApi.resumo(c.id), ou(crescimentoApi.agenda(c.id), [])]).then(([resumo, agenda]) => ({
          nome: c.nome,
          podeEditar: c.podeEditar,
          resumo,
          vacinas: agenda.filter((item) => item.tipo === 'VACINA'),
        })),
        null,
      ),
    ),
  );
  return resumos.filter((r): r is CriancaDoAviso => r !== null);
}

export function useAvisos(financas: FinancasHome, versao: number) {
  const { isAdmin } = useUsuario();
  const [fontes, setFontes] = useState<Fontes>(VAZIO);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    Promise.all([
      isAdmin ? ou(servidorService.host(), null) : Promise.resolve(null),
      isAdmin ? ou(servidorService.previsaoDosDiscos(), []) : Promise.resolve([]),
      isAdmin ? ou(servidorService.internet(), null) : Promise.resolve(null),
      isAdmin
        ? ou(servidorService.velocidade(diasAtras(DIAS_INTERNET - 1), dateToISO(new Date())), [])
        : Promise.resolve([]),
      isAdmin ? ou(passagensService.listar(DIAS_PAINEL_ROBOS), null) : Promise.resolve(null),
      isAdmin ? ou(precosService.painel(DIAS_PAINEL_ROBOS), null) : Promise.resolve(null),
      isAdmin ? ou(arCondicionadoService.agora(), null) : Promise.resolve(null),
      isAdmin ? ou(geracaoSolarService.saude(), null) : Promise.resolve(null),
      isAdmin ? ou(veiculosService.listar(), []) : Promise.resolve([]),
      ou(criancasComResumo(), []),
      ou(agendaService.itens(diasAtras(DIAS_AGENDA_ATRAS), diasAtras(-DIAS_AGENDA_A_FRENTE)), []),
      ou(agendaService.google(), null),
    ])
      .then(([host, previsoes, internet, testes, passagens, precos, ar, solar, carros, criancas, agenda, google]) => {
        if (ativo)
          setFontes({
            host,
            previsoes,
            internet,
            testes,
            passagens,
            precos,
            ar,
            solar,
            carros,
            criancas,
            agenda,
            google,
          });
      })
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, [isAdmin, versao]);

  const avisos = useMemo<InsightDia[]>(
    () =>
      ordenarAvisos([
        avisosFinancas(financas),
        avisosServidor(fontes.host, fontes.previsoes),
        avisosInternet(fontes.internet, fontes.testes),
        avisosPassagens(fontes.passagens),
        avisosPrecos(fontes.precos),
        avisosAr(fontes.ar),
        avisosSolar(fontes.solar),
        avisosCarros(fontes.carros),
        avisosCrescimento(fontes.criancas),
        avisosAgenda(fontes.agenda),
        avisosGoogle(fontes.google),
      ]),
    [financas, fontes],
  );

  return { avisos, carregando: carregando || financas.estado === 'carregando' };
}
