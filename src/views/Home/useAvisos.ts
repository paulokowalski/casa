import { useEffect, useMemo, useState } from 'react';
import { useUsuario } from '../../contexts/AuthContext';
import { servidorService } from '../../services/servidor';
import { passagensService } from '../../services/passagens';
import { precosService } from '../../services/precos';
import { crescimentoApi } from '../../modulos/crescimento/api';
import { agendaService } from '../../services/agenda';
import type { ItemAgenda } from '../../types/agenda';
import type { InternetAgora, ServidorHost, TesteVelocidade } from '../../types/servidor';
import type { Passagens } from '../../types/passagens';
import type { PainelPrecos } from '../../types/precos';
import type { InsightDia } from './useDashboardData';
import type { FinancasHome } from './useFinancasHome';
import {
  DIAS_AGENDA_A_FRENTE,
  DIAS_AGENDA_ATRAS,
  avisosAgenda,
  avisosCrescimento,
  avisosFinancas,
  avisosInternet,
  avisosPassagens,
  avisosPrecos,
  avisosServidor,
  ordenarAvisos,
  type CriancaDoAviso,
} from './avisos';
import { diasAtras, isoLocal } from '../Servidor/formatos';

interface Fontes {
  host: ServidorHost | null;
  internet: InternetAgora | null;
  testes: TesteVelocidade[];
  passagens: Passagens | null;
  precos: PainelPrecos | null;
  criancas: CriancaDoAviso[];
  agenda: ItemAgenda[];
}

const VAZIO: Fontes = {
  host: null,
  internet: null,
  testes: [],
  passagens: null,
  precos: null,
  criancas: [],
  agenda: [],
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
        crescimentoApi.resumo(c.id).then((resumo) => ({ nome: c.nome, podeEditar: c.podeEditar, resumo })),
        null,
      ),
    ),
  );
  return resumos.filter((r): r is CriancaDoAviso => r !== null);
}

/** Avisos de todos os módulos para o Resumo do dia. Telas só de administrador só entram para ele. */
export function useAvisos(financas: FinancasHome, versao: number) {
  const { isAdmin } = useUsuario();
  const [fontes, setFontes] = useState<Fontes>(VAZIO);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    Promise.all([
      isAdmin ? ou(servidorService.host(), null) : Promise.resolve(null),
      isAdmin ? ou(servidorService.internet(), null) : Promise.resolve(null),
      isAdmin
        ? ou(servidorService.velocidade(diasAtras(DIAS_INTERNET - 1), isoLocal(new Date())), [])
        : Promise.resolve([]),
      isAdmin ? ou(passagensService.listar(DIAS_PAINEL_ROBOS), null) : Promise.resolve(null),
      isAdmin ? ou(precosService.painel(DIAS_PAINEL_ROBOS), null) : Promise.resolve(null),
      ou(criancasComResumo(), []),
      ou(agendaService.itens(diasAtras(DIAS_AGENDA_ATRAS), diasAtras(-DIAS_AGENDA_A_FRENTE)), []),
    ])
      .then(([host, internet, testes, passagens, precos, criancas, agenda]) => {
        if (ativo) setFontes({ host, internet, testes, passagens, precos, criancas, agenda });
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
        avisosServidor(fontes.host),
        avisosInternet(fontes.internet, fontes.testes),
        avisosPassagens(fontes.passagens),
        avisosPrecos(fontes.precos),
        avisosCrescimento(fontes.criancas),
        avisosAgenda(fontes.agenda),
      ]),
    [financas, fontes],
  );

  return { avisos, carregando: carregando || financas.estado === 'carregando' };
}
