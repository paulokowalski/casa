export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

type Valor = string | number;

const query = (params: Record<string, Valor>) =>
  '?' +
  Object.entries(params)
    .map(([chave, valor]) => `${chave}=${encodeURIComponent(String(valor))}`)
    .join('&');

export const API_URLS = {
  DOLLAR: 'https://economia.awesomeapi.com.br/last/USD-BRL',
  EURO: 'https://economia.awesomeapi.com.br/last/EUR-BRL',

  AUTH_LOGIN: '/v1/auth/login',
  AUTH_ME: '/v1/auth/me',
  AUTH_SENHA: '/v1/auth/senha',
  CRESCIMENTO_FOTOS_SESSAO: '/v1/crescimento/fotos/sessao',

  PESSOAS: '/v1/pessoas',
  ERROS_TELA: '/v1/erros-tela',
  PESSOA_ID: (id: Valor) => `/v1/pessoas/${id}`,

  DESPESA_SEM_MES: (ano: Valor, pessoa: Valor) => `/v1/despesas/${ano}${query({ pessoa })}`,

  COMPRA: (ano: Valor, mes: Valor, pessoa: Valor, cartao: Valor, ultimaParcela: Valor) =>
    `/v1/compras/parcelas/${ano}/${mes}${query({ pessoa, cartao, ultimaParcela })}`,
  COMPRA_PERIODO: (de: string, ate: string, pessoa: Valor, cartao: Valor) =>
    `/v1/compras/parcelas${query({ de, ate, pessoa, cartao })}`,
  COMPRAS: (pessoa: Valor, cartao: Valor) => `/v1/compras${query({ pessoa, cartao })}`,
  COMPRA_ID: (id?: Valor) => (id ? `/v1/compras/${id}` : `/v1/compras`),

  CATEGORIAS: '/v1/categorias',
  CATEGORIA_GRUPO: (id: string) => `/v1/categorias/${id}/grupo`,

  CARTOES: '/v1/cartoes',
  CARTOES_FATURAS_EM_ABERTO: '/v1/cartoes/faturas-em-aberto',
  CARTAO_ID: (id: string) => `/v1/cartoes/${id}`,
  CARTAO_FATURAS: (id: Valor) => `/v1/cartoes/${id}/faturas`,
  CARTAO_FATURA: (id: Valor, ano: Valor, mes: Valor) => `/v1/cartoes/${id}/faturas/${ano}/${mes}`,

  AGENDA: '/v1/agenda',
  AGENDA_COMPROMISSOS: '/v1/agenda/compromissos',
  AGENDA_COMPROMISSO: (id: string) => `/v1/agenda/compromissos/${id}`,
  AGENDA_COMPROMISSO_CONCLUIDO: (id: string) => `/v1/agenda/compromissos/${id}/concluido`,
  AGENDA_COMPROMISSO_DATA: (id: string, data: string) => `/v1/agenda/compromissos/${id}/datas/${data}`,
  AGENDA_CONFIGURACAO: '/v1/agenda/configuracao',
  AGENDA_TESTE_TELEGRAM: '/v1/agenda/configuracao/teste-telegram',
  AGENDA_GOOGLE: '/v1/agenda/google',
  AGENDA_GOOGLE_CONEXAO: '/v1/agenda/google/conexao',
  AGENDA_GOOGLE_CONCLUIR: '/v1/agenda/google/conexao/concluir',
  AGENDA_GOOGLE_SINCRONIZACAO: '/v1/agenda/google/sincronizacao',

  CONTAS: '/v1/contas',
  CONTA_ID: (id: string) => `/v1/contas/${id}`,
  CONTA_ANTECIPACAO: (id: string) => `/v1/contas/${id}/antecipacao`,
  CONTA_EXTRATO: (id: string) => `/v1/contas/${id}/extrato`,
  CONTAS_LANCAMENTOS: '/v1/contas/lancamentos',
  CONTA_LANCAMENTO_ID: (id: string) => `/v1/contas/lancamentos/${id}`,
  RENDA: (ano: Valor, mes: Valor) => `/v1/rendas/${ano}/${Number(mes)}`,
  ORCAMENTO_CARTAO: (ano: Valor, mes: Valor) => `/v1/orcamentos-cartao/${ano}/${Number(mes)}`,
  FATURAS: '/v1/faturas',
  FATURA_DO_CARTAO: (competencia: string, cartaoId: string) => {
    const [ano, mes] = competencia.split('-').map(Number);
    return `/v1/faturas/${ano}/${mes}/cartoes/${cartaoId}`;
  },

  FILTRO_ANOS: '/v1/filtros/anos',
  FILTRO_MESES: (ano: Valor) => `/v1/filtros/meses${query({ ano })}`,
  FILTRO_PESSOAS: (ano: Valor, mes: Valor) => `/v1/filtros/pessoas${query({ ano, mes })}`,
  FILTRO_CARTAO: (ano: Valor, mes: Valor, pessoa: Valor) => `/v1/filtros/cartoes${query({ ano, mes, pessoa })}`,
  FILTRO_CATEGORIAS: '/v1/filtros/categorias',
  FILTRO_TIPOS_LANCAMENTOS: '/v1/filtros/tipos-lancamento',

  GERACAO_SOLAR: (data: string) => `/v1/geracao-solar${query({ data })}`,
  GERACAO_SOLAR_ANO: (ano: Valor) => `/v1/geracao-solar/${ano}`,
  GERACAO_SOLAR_TARIFA: '/v1/geracao-solar/tarifa',
  GERACAO_SOLAR_SAUDE: '/v1/geracao-solar/saude',
  GERACAO_SOLAR_SISTEMA: '/v1/geracao-solar/sistema',
  GERACAO_SOLAR_RETORNO: (ano: Valor, mes: Valor) => `/v1/geracao-solar/retorno${query({ ano, mes })}`,
  GERACAO_SOLAR_ANO_MES: (ano: Valor, mes: Valor) => `/v1/geracao-solar/${ano}/${mes}`,

  VEICULOS: '/v1/veiculos',
  VEICULO_ID: (id: string) => `/v1/veiculos/${id}`,
  VEICULO_CUIDADOS: (id: string) => `/v1/veiculos/${id}/cuidados`,
  VEICULO_CUIDADO: (id: string, cuidadoId: string) => `/v1/veiculos/${id}/cuidados/${cuidadoId}`,
  VEICULO_CUIDADO_FEITO: (id: string, cuidadoId: string) => `/v1/veiculos/${id}/cuidados/${cuidadoId}/feito`,
  VEICULO_QUILOMETRAGENS: (id: string) => `/v1/veiculos/${id}/quilometragens`,
  VEICULO_QUILOMETRAGEM: (id: string, registroId: string) => `/v1/veiculos/${id}/quilometragens/${registroId}`,
  FIPE_MARCAS: '/v1/veiculos/fipe/marcas',
  FIPE_MODELOS: (marca: string) => `/v1/veiculos/fipe/marcas/${encodeURIComponent(marca)}/modelos`,
  FIPE_ANOS: (marca: string, modelo: string) =>
    `/v1/veiculos/fipe/marcas/${encodeURIComponent(marca)}/modelos/${encodeURIComponent(modelo)}/anos`,
  FIPE_MODELO_ANO: (marca: string, modelo: string, ano: string) =>
    `/v1/veiculos/fipe/marcas/${encodeURIComponent(marca)}/modelos/${encodeURIComponent(modelo)}/anos/${encodeURIComponent(ano)}`,
  FIPE_CODIGO_ANOS: (codigo: string) => `/v1/veiculos/fipe/codigos/${encodeURIComponent(codigo)}/anos`,
  FIPE_CODIGO_ANO: (codigo: string, ano: string) =>
    `/v1/veiculos/fipe/codigos/${encodeURIComponent(codigo)}/anos/${encodeURIComponent(ano)}`,

  SERVIDOR_AGORA: '/v1/servidor/agora',
  SERVIDOR_DISCOS_PREVISAO: '/v1/servidor/discos/previsao',
  SERVIDOR_DIA: '/v1/servidor/dia',
  SERVIDOR_DIAS: '/v1/servidor/dias',
  SERVIDOR_HOST: '/v1/servidor/host',
  SERVIDOR_PROCESSOS: '/v1/servidor/processos',
  SERVIDOR_EVENTOS: '/v1/servidor/eventos',
  SERVIDOR_INTERNET: '/v1/servidor/internet',
  SERVIDOR_INTERNET_DIA: '/v1/servidor/internet/dia',
  SERVIDOR_INTERNET_VELOCIDADE: '/v1/servidor/internet/velocidade',
  SERVIDOR_VENTILACAO: '/v1/servidor/ventilacao',
  SERVIDOR_VENTILACAO_DIA: '/v1/servidor/ventilacao/dia',
  SERVIDOR_VENTILACAO_DIAS: '/v1/servidor/ventilacao/dias',
  AR_CONDICIONADO: '/v1/ar-condicionado',
  AR_CONDICIONADO_COMANDO: '/v1/ar-condicionado/comando',
  AR_CONDICIONADO_DESLIGAR_EM: '/v1/ar-condicionado/desligar-em',
  AR_CONDICIONADO_DIA: '/v1/ar-condicionado/dia',
  AR_CONDICIONADO_DIAS: '/v1/ar-condicionado/dias',
  AR_CONDICIONADO_HORAS: '/v1/ar-condicionado/horas',
  AR_CONDICIONADO_LIMITE_LIGADO: '/v1/ar-condicionado/limite-ligado',
  AR_CONDICIONADO_POTENCIA_NOMINAL: '/v1/ar-condicionado/potencia-nominal',
  AR_CONDICIONADO_SOL: '/v1/ar-condicionado/sol',

  PIHOLE_RESUMO: '/v1/servidor/pihole/resumo',
  PIHOLE_RANKING: '/v1/servidor/pihole/ranking',
  PIHOLE_CONSULTAS: '/v1/servidor/pihole/consultas',
  PIHOLE_APARELHOS: '/v1/servidor/pihole/aparelhos',
  PIHOLE_SISTEMA: '/v1/servidor/pihole/sistema',
  PIHOLE_BLOQUEIO: '/v1/servidor/pihole/bloqueio',
  PIHOLE_ATUALIZAR_LISTAS: '/v1/servidor/pihole/listas/atualizar',
  PIHOLE_REINICIAR_DNS: '/v1/servidor/pihole/dns/reiniciar',
  PIHOLE_MENSAGEM_ID: (id: Valor) => `/v1/servidor/pihole/mensagens/${id}`,
  PIHOLE_DOMINIOS: '/v1/servidor/pihole/dominios',
  PIHOLE_DOMINIO_ID: (id: Valor) => `/v1/servidor/pihole/dominios/${id}`,
  PIHOLE_LISTAS: '/v1/servidor/pihole/listas',
  PIHOLE_LISTA_ID: (id: Valor) => `/v1/servidor/pihole/listas/${id}`,

  PASSAGENS: '/v1/passagens',
  PASSAGENS_ROTAS: '/v1/passagens/rotas',
  PASSAGENS_ROTA_ID: (id: Valor) => `/v1/passagens/rotas/${id}`,
  PASSAGENS_ROTA_ATIVA: (id: Valor) => `/v1/passagens/rotas/${id}/ativa`,
  PASSAGENS_COMPRAS: '/v1/passagens/compras',
  PASSAGENS_COMPRA_ID: (id: Valor) => `/v1/passagens/compras/${id}`,

  PRECOS: '/v1/precos',
  PRECOS_PRODUTOS: '/v1/precos/produtos',
  PRECOS_PRODUTO_ID: (id: Valor) => `/v1/precos/produtos/${id}`,
  PRECOS_PRODUTO_ATIVO: (id: Valor) => `/v1/precos/produtos/${id}/ativo`,
  PRECOS_PALAVRAS_DO_ANUNCIO: (id: Valor) => `/v1/precos/produtos/${id}/palavras-do-anuncio`,
  PRECOS_PALAVRAS_PROIBIDAS: (id: Valor) => `/v1/precos/produtos/${id}/palavras-proibidas`,
  PRECOS_COMPRAS: '/v1/precos/compras',
  PRECOS_COMPRA_ID: (id: Valor) => `/v1/precos/compras/${id}`,
};
