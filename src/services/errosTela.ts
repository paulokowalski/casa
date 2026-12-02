import { API_BASE_URL, API_URLS } from '../config/urls';
import { sessaoStorage } from './sessao';

const CHAVE_RECARGA = 'casa.recargaPorVersaoNova';
/** Evita ficar recarregando em loop se o arquivo continuar faltando (ex.: servidor fora do ar). */
const INTERVALO_ENTRE_RECARGAS_MS = 30_000;
const MAXIMO_POR_PAGINA = 20;
const LIMITE_TEXTO = 4000;

let enviados = 0;

/**
 * Erro de arquivo de tela que não existe mais: o app aberto é de uma versão anterior ao último deploy e pede um
 * arquivo (com hash no nome) que o build novo apagou. Mensagens do Chrome, do Safari e do Firefox.
 */
export function ehErroDeVersaoAntiga(erro: unknown): boolean {
  const mensagem = erro instanceof Error ? erro.message : String(erro);
  return /dynamically imported module|Importing a module script failed|Unable to preload CSS/i.test(mensagem);
}

/** Recarrega a página para abrir a versão nova; devolve false se já recarregou há pouco (não entra em loop). */
export function recarregarParaVersaoNova(): boolean {
  try {
    const ultima = Number(sessionStorage.getItem(CHAVE_RECARGA) ?? 0);
    if (Date.now() - ultima < INTERVALO_ENTRE_RECARGAS_MS) return false;
    sessionStorage.setItem(CHAVE_RECARGA, String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}

/**
 * Manda para a casa-api (que grava no log dela) um erro que derrubou a tela. Só vai o endereço da tela, sem os
 * parâmetros, que podem ter dados. Nunca falha: sem login ou sem rede, o erro fica só no console.
 * Usa fetch com keepalive para o envio terminar mesmo se a página recarregar logo em seguida.
 */
export function registrarErroDaTela(erro: unknown, componentes?: string | null): void {
  const token = sessaoStorage.ler()?.token;
  if (!token || enviados >= MAXIMO_POR_PAGINA) return;
  enviados++;
  const e = erro instanceof Error ? erro : new Error(String(erro));
  const corpo = {
    mensagem: `${e.name}: ${e.message}`.slice(0, LIMITE_TEXTO),
    pilha: e.stack?.slice(0, LIMITE_TEXTO) ?? null,
    componentes: componentes?.slice(0, LIMITE_TEXTO) ?? null,
    tela: window.location.pathname,
    versao: __VERSAO__,
    navegador: navigator.userAgent,
  };
  const base = (API_BASE_URL ?? '').replace(/\/$/, '');
  fetch(`${base}${API_URLS.ERROS_TELA}`, {
    method: 'POST',
    keepalive: true,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(corpo),
  }).catch(() => undefined);
}
