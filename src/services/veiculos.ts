import { api, apiErrorMessage } from './api';
import { API_URLS } from '../config/urls';
import type { ConsultaFipe, OpcaoFipe, Veiculo, VeiculoInput } from '../types/veiculos';

async function comErro<T>(promessa: Promise<{ data: T }>, mensagem: string): Promise<T> {
  try {
    return (await promessa).data;
  } catch (error) {
    throw new Error(apiErrorMessage(error, mensagem), { cause: error });
  }
}

export const veiculosService = {
  listar: () => comErro(api.get<Veiculo[]>(API_URLS.VEICULOS), 'Não foi possível carregar os carros.'),

  /** Confere o código e o ano na tabela FIPE e já registra o valor do mês. */
  criar: (veiculo: VeiculoInput) =>
    comErro(api.post<Veiculo>(API_URLS.VEICULOS, veiculo), 'Não foi possível cadastrar o carro.'),

  atualizar: (id: string, veiculo: VeiculoInput) =>
    comErro(api.put<Veiculo>(API_URLS.VEICULO_ID(id), veiculo), 'Não foi possível salvar o carro.'),

  /** Para de monitorar; o histórico de valores fica guardado. */
  remover: (id: string) => comErro(api.delete<void>(API_URLS.VEICULO_ID(id)), 'Não foi possível excluir o carro.'),

  marcas: () => comErro(api.get<OpcaoFipe[]>(API_URLS.FIPE_MARCAS), 'Não foi possível carregar as marcas da FIPE.'),

  modelos: (marca: string) =>
    comErro(api.get<OpcaoFipe[]>(API_URLS.FIPE_MODELOS(marca)), 'Não foi possível carregar os modelos da FIPE.'),

  anos: (marca: string, modelo: string) =>
    comErro(api.get<OpcaoFipe[]>(API_URLS.FIPE_ANOS(marca, modelo)), 'Não foi possível carregar os anos da FIPE.'),

  consultarModelo: (marca: string, modelo: string, ano: string) =>
    comErro(api.get<ConsultaFipe>(API_URLS.FIPE_MODELO_ANO(marca, modelo, ano)), 'Não foi possível consultar a FIPE.'),

  anosDoCodigo: (codigo: string) =>
    comErro(api.get<OpcaoFipe[]>(API_URLS.FIPE_CODIGO_ANOS(codigo)), 'Código FIPE não encontrado.'),

  consultar: (codigo: string, ano: string) =>
    comErro(api.get<ConsultaFipe>(API_URLS.FIPE_CODIGO_ANO(codigo, ano)), 'Não foi possível consultar a FIPE.'),
};
