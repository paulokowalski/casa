import { api, apiErrorMessage } from './api';
import { API_URLS } from '../config/urls';
import type {
  UsuarioDisponivel,
  Album,
  AlbumInput,
  Compromisso,
  ConsultaInput,
  ConsultaMarcada,
  Crianca,
  CriancaInput,
  Curva,
  Familia,
  Foto,
  Indicador,
  LinhaDoTempo,
  Marco,
  Marcos,
  Medicao,
  Papel,
  PerguntaDaConsulta,
  Registro,
  RegistroInput,
  Resumo,
  TipoRegistro,
  VacinaExtra,
  VacinaInput,
  Vacinas,
  Dose,
  Exame,
  ExameInput,
} from '../types/crescimento';

const BASE = '/v1/crescimento';
const C = (id: string) => `${BASE}/criancas/${id}`;

async function chamar<T>(promessa: Promise<{ data: T }>, mensagem: string): Promise<T> {
  try {
    return (await promessa).data;
  } catch (error) {
    throw new Error(apiErrorMessage(error, mensagem), { cause: error });
  }
}

export const crescimentoApi = {
  familias: () => chamar(api.get<Familia[]>(`${BASE}/familias`), 'Não foi possível carregar as famílias.'),
  criarFamilia: (nome: string) =>
    chamar(api.post<Familia>(`${BASE}/familias`, { nome }), 'Não foi possível criar a família.'),
  salvarMembro: (familiaId: string, usuarioId: number, papel: Papel) =>
    chamar(
      api.put<Familia>(`${BASE}/familias/${familiaId}/membros`, { usuarioId, papel }),
      'Não foi possível salvar o membro.',
    ),
  removerMembro: (familiaId: string, usuarioId: number) =>
    chamar(
      api.delete<void>(`${BASE}/familias/${familiaId}/membros/${usuarioId}`),
      'Não foi possível remover o membro.',
    ),

  criancas: (familiaId: string) =>
    chamar(api.get<Crianca[]>(`${BASE}/familias/${familiaId}/criancas`), 'Não foi possível carregar as crianças.'),
  criarCrianca: (familiaId: string, dados: CriancaInput) =>
    chamar(api.post<Crianca>(`${BASE}/familias/${familiaId}/criancas`, dados), 'Não foi possível cadastrar a criança.'),
  atualizarCrianca: (id: string, dados: CriancaInput) =>
    chamar(api.put<Crianca>(C(id), dados), 'Não foi possível salvar os dados da criança.'),
  excluirCrianca: (id: string) => chamar(api.delete<void>(C(id)), 'Não foi possível excluir.'),

  resumo: (id: string) => chamar(api.get<Resumo>(`${C(id)}/resumo`), 'Não foi possível carregar o resumo.'),
  curva: (id: string, indicador: Indicador) =>
    chamar(api.get<Curva>(`${C(id)}/curvas/${indicador}`), 'Não foi possível carregar a curva.'),
  excluirMedicao: (id: string, medicaoId: string) =>
    chamar(api.delete<void>(`${C(id)}/medicoes/${medicaoId}`), 'Não foi possível excluir a medição.'),

  enviarFoto: (id: string, arquivo: File) => {
    const form = new FormData();
    form.append('arquivo', arquivo);
    return chamar(
      api.post<Foto>(`${C(id)}/fotos`, form, { timeout: 120_000 }),
      `Não foi possível enviar ${arquivo.name}.`,
    );
  },
  /** Grava o cookie que deixa as <img> abrirem as fotos com o login (vale só nas rotas das fotos). */
  abrirFotos: () =>
    chamar(api.post<void>(`${BASE}/fotos/sessao`), 'Não foi possível abrir as fotos.').then(() => undefined),
  excluirFoto: (fotoId: string) =>
    chamar(api.delete<void>(`${BASE}/fotos/${fotoId}`), 'Não foi possível apagar a foto.'),

  linhaDoTempo: (
    id: string,
    opcoes: { pagina?: number; tamanho?: number; tipo?: TipoRegistro | null; soComFotos?: boolean },
  ) =>
    chamar(
      api.get<LinhaDoTempo>(`${C(id)}/linha-do-tempo`, {
        params: {
          pagina: opcoes.pagina ?? 0,
          tamanho: opcoes.tamanho ?? 20,
          tipo: opcoes.tipo ?? undefined,
          soComFotos: opcoes.soComFotos || undefined,
        },
      }),
      'Não foi possível carregar a linha do tempo.',
    ),
  criarRegistro: (id: string, dados: RegistroInput) =>
    chamar(api.post<Registro>(`${C(id)}/registros`, dados), 'Não foi possível salvar o registro.'),
  atualizarRegistro: (id: string, registroId: string, dados: RegistroInput) =>
    chamar(api.put<Registro>(`${C(id)}/registros/${registroId}`, dados), 'Não foi possível salvar o registro.'),
  registro: (id: string, registroId: string) =>
    chamar(api.get<Registro>(`${C(id)}/registros/${registroId}`), 'Não foi possível carregar o registro.'),
  excluirRegistro: (id: string, registroId: string) =>
    chamar(api.delete<void>(`${C(id)}/registros/${registroId}`), 'Não foi possível excluir o registro.'),

  album: (id: string) => chamar(api.get<Album>(`${C(id)}/album`), 'Não foi possível carregar o álbum.'),
  salvarNoAlbum: (id: string, chave: string, dados: AlbumInput) =>
    chamar(api.put<Registro>(`${C(id)}/album/${chave}`, dados), 'Não foi possível guardar no álbum.'),
  novoEspecial: (id: string, dados: AlbumInput) =>
    chamar(api.post<Registro>(`${C(id)}/album/especiais`, dados), 'Não foi possível criar o momento.'),
  tirarDoAlbum: (id: string, chave: string) =>
    chamar(api.delete<void>(`${C(id)}/album/${chave}`), 'Não foi possível tirar do álbum.'),

  marcos: (id: string) => chamar(api.get<Marcos>(`${C(id)}/marcos`), 'Não foi possível carregar os marcos.'),
  marcar: (id: string, marcoId: string, atingidoEm?: string, nota?: string) =>
    chamar(api.put<Marco>(`${C(id)}/marcos/${marcoId}`, { atingidoEm, nota }), 'Não foi possível marcar.'),
  marcarFase: (id: string, faixaId: string) =>
    chamar(api.post<Marcos>(`${C(id)}/marcos/fases/${faixaId}`), 'Não foi possível marcar a fase.'),
  desmarcar: (id: string, marcoId: string) =>
    chamar(api.delete<void>(`${C(id)}/marcos/${marcoId}`), 'Não foi possível desmarcar.'),

  vacinas: (id: string) => chamar(api.get<Vacinas>(`${C(id)}/vacinas`), 'Não foi possível carregar as vacinas.'),
  aplicarVacina: (id: string, vacinaId: string, dados: VacinaInput) =>
    chamar(api.put<Dose>(`${C(id)}/vacinas/${vacinaId}`, dados), 'Não foi possível registrar a vacina.'),
  aplicarExtra: (id: string, dados: VacinaInput & { nome: string }) =>
    chamar(api.post<VacinaExtra>(`${C(id)}/vacinas/extras`, dados), 'Não foi possível registrar a vacina.'),
  removerVacina: (id: string, vacinaId: string) =>
    chamar(api.delete<void>(`${C(id)}/vacinas/${vacinaId}`), 'Não foi possível desfazer.'),

  agenda: (id: string) => chamar(api.get<Compromisso[]>(`${C(id)}/agenda`), 'Não foi possível carregar a agenda.'),

  medicoes: (id: string) => chamar(api.get<Medicao[]>(`${C(id)}/medicoes`), 'Não foi possível carregar as medidas.'),

  consultas: (id: string) =>
    chamar(api.get<ConsultaMarcada[]>(`${C(id)}/consultas`), 'Não foi possível carregar as consultas.'),
  marcarConsulta: (id: string, dados: ConsultaInput) =>
    chamar(api.post<ConsultaMarcada>(`${C(id)}/consultas`, dados), 'Não foi possível marcar a consulta.'),
  remarcarConsulta: (id: string, consultaId: string, dados: ConsultaInput) =>
    chamar(
      api.put<ConsultaMarcada>(`${C(id)}/consultas/${consultaId}`, dados),
      'Não foi possível remarcar a consulta.',
    ),
  desmarcarConsulta: (id: string, consultaId: string) =>
    chamar(api.delete<void>(`${C(id)}/consultas/${consultaId}`), 'Não foi possível desmarcar a consulta.'),

  perguntas: (id: string) =>
    chamar(api.get<PerguntaDaConsulta[]>(`${C(id)}/perguntas`), 'Não foi possível carregar as perguntas.'),
  criarPergunta: (id: string, texto: string) =>
    chamar(api.post<PerguntaDaConsulta>(`${C(id)}/perguntas`, { texto }), 'Não foi possível guardar a pergunta.'),
  alterarPergunta: (id: string, { id: perguntaId, texto, feita }: PerguntaDaConsulta) =>
    chamar(
      api.put<PerguntaDaConsulta>(`${C(id)}/perguntas/${perguntaId}`, { texto, feita }),
      'Não foi possível salvar a pergunta.',
    ),
  excluirPergunta: (id: string, perguntaId: string) =>
    chamar(api.delete<void>(`${C(id)}/perguntas/${perguntaId}`), 'Não foi possível apagar a pergunta.'),

  exames: (id: string) => chamar(api.get<Exame[]>(`${C(id)}/exames`), 'Não foi possível carregar os exames.'),
  enviarExame: (id: string, arquivo: File, dados: ExameInput) => {
    const form = new FormData();
    form.append('arquivo', arquivo);
    form.append('titulo', dados.titulo);
    form.append('data', dados.data);
    if (dados.observacao) form.append('observacao', dados.observacao);
    return chamar(
      api.post<Exame>(`${C(id)}/exames`, form, { timeout: 120_000 }),
      `Não foi possível enviar ${arquivo.name}.`,
    );
  },
  atualizarExame: (id: string, exameId: string, dados: ExameInput) =>
    chamar(api.put<Exame>(`${C(id)}/exames/${exameId}`, dados), 'Não foi possível salvar o exame.'),
  excluirExame: (id: string, exameId: string) =>
    chamar(api.delete<void>(`${C(id)}/exames/${exameId}`), 'Não foi possível excluir o exame.'),
  /** O arquivo vem com o login (não há link público); a tela mostra com um endereço blob: local. */
  arquivoExame: (id: string, exameId: string) =>
    chamar(
      api.get<Blob>(`${C(id)}/exames/${exameId}/arquivo`, { responseType: 'blob', timeout: 120_000 }),
      'Não foi possível abrir o exame.',
    ),
};

export async function listarUsuarios(): Promise<UsuarioDisponivel[] | null> {
  try {
    const { data } = await api.get<{ id: number; nome: string; ativo: boolean; temAcesso: boolean }[]>(
      API_URLS.PESSOAS,
    );
    return data.filter((p) => p.ativo && p.temAcesso).map((p) => ({ id: p.id, nome: p.nome }));
  } catch {
    return null;
  }
}
