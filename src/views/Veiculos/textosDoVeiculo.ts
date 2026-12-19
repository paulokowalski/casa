import type { ConsultaFipe, Veiculo } from '../../types/veiculos';

export function fipeDoVeiculo(veiculo: Veiculo): ConsultaFipe {
  return {
    codigoFipe: veiculo.codigoFipe,
    anoModelo: veiculo.anoModelo,
    marca: veiculo.marca,
    modelo: veiculo.modelo,
    ano: veiculo.ano,
    combustivel: veiculo.combustivel,
    valor: veiculo.valorAtual ?? 0,
    mesReferencia: veiculo.mesReferencia ?? '',
  };
}

export function rodapeDoHistorico(meses: number): string {
  return `${meses} ${meses === 1 ? 'mês' : 'meses'} de histórico`;
}

export function rodapeDoValor(mesReferencia: string | null): string {
  return mesReferencia ? `referência ${mesReferencia}` : 'sem consulta ainda';
}

export function mensagemDoSalvo(apelido: string, edicao: boolean): string {
  return edicao ? `"${apelido}" salvo.` : `"${apelido}" cadastrado. A FIPE é consultada todo dia.`;
}
