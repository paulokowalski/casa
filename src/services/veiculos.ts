import { api, comErro } from './api';
import { API_URLS } from '../config/urls';
import { comCuidados } from '../lib/veiculos/cuidados';
import type {
  CarroDaApi,
  ConsultaFipe,
  CuidadoInput,
  OpcaoFipe,
  ProximaVez,
  Veiculo,
  VeiculoInput,
} from '../types/veiculos';

export const veiculosService = {
  listar: async () => {
    const carros = await comErro(api.get<CarroDaApi[]>(API_URLS.VEICULOS), 'Não foi possível carregar os carros.');
    return carros.map(comCuidados);
  },

  /** Confere o código e o ano na tabela FIPE e já registra o valor do mês. */
  criar: (veiculo: VeiculoInput) =>
    comErro(api.post<Veiculo>(API_URLS.VEICULOS, veiculo), 'Não foi possível cadastrar o carro.'),

  atualizar: (id: string, veiculo: VeiculoInput) =>
    comErro(api.put<Veiculo>(API_URLS.VEICULO_ID(id), veiculo), 'Não foi possível salvar o carro.'),

  /** Para de monitorar; o histórico de valores fica guardado. */
  remover: (id: string) => comErro(api.delete<void>(API_URLS.VEICULO_ID(id)), 'Não foi possível excluir o carro.'),

  adicionarCuidado: (id: string, cuidado: CuidadoInput) =>
    comErro(api.post<void>(API_URLS.VEICULO_CUIDADOS(id), cuidado), 'Não foi possível adicionar o cuidado.'),

  alterarCuidado: (id: string, cuidadoId: string, cuidado: CuidadoInput) =>
    comErro(api.put<void>(API_URLS.VEICULO_CUIDADO(id, cuidadoId), cuidado), 'Não foi possível salvar o cuidado.'),

  marcarCuidadoFeito: (id: string, cuidadoId: string, proxima: ProximaVez) =>
    comErro(
      api.post<void>(API_URLS.VEICULO_CUIDADO_FEITO(id, cuidadoId), proxima),
      'Não foi possível marcar como feito.',
    ),

  removerCuidado: (id: string, cuidadoId: string) =>
    comErro(api.delete<void>(API_URLS.VEICULO_CUIDADO(id, cuidadoId)), 'Não foi possível excluir o cuidado.'),

  registrarQuilometragem: (id: string, km: number) =>
    comErro(api.post<void>(API_URLS.VEICULO_QUILOMETRAGENS(id), { km }), 'Não foi possível registrar a quilometragem.'),

  apagarQuilometragem: (id: string, registroId: string) =>
    comErro(
      api.delete<void>(API_URLS.VEICULO_QUILOMETRAGEM(id, registroId)),
      'Não foi possível apagar a quilometragem.',
    ),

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
