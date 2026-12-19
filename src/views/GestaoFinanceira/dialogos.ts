import { mesIdx, rotuloMesLongo } from '../../lib/financas/parcelas';
import { maskCurrencyInput } from '../../utils/format';

export const mesDaCompetencia = (competencia: string) =>
  rotuloMesLongo(mesIdx({ ano: Number(competencia.slice(0, 4)), mes: Number(competencia.slice(5, 7)) })).toLowerCase();

export const mensagemDaExclusao = (encerrar: boolean) => (encerrar ? 'Conta encerrada.' : 'Conta excluída.');

export const mensagemDaAntecipacao = (quantidade: number, descricao: string) =>
  `${quantidade} ${quantidade === 1 ? 'parcela antecipada' : 'parcelas antecipadas'} em ${descricao}.`;

export const valorSemSinal = (texto: string) => maskCurrencyInput(texto.replace('-', ''));
