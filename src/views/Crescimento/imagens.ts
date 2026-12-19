import type { Foto } from '../../types/crescimento';

/** Larguras máximas que a API grava (Variante MINI e MEDIA da casa-api). */
const LARGURA_MINI = 480;
const LARGURA_MEDIA = 1600;

/** srcset com a miniatura e a média: o navegador baixa a menor que basta para o tamanho na tela. */
export function srcSetFoto(foto: Foto): string {
  return `${foto.urls.mini} ${LARGURA_MINI}w, ${foto.urls.media} ${LARGURA_MEDIA}w`;
}

/**
 * Endereço que o visor mostra: a miniatura (que costuma já estar no cache) até a média desta foto carregar.
 * `carregada` é a média que terminou de baixar por último.
 */
export function srcDoVisor(foto: Foto, carregada: string | null): string {
  return carregada === foto.urls.media ? foto.urls.media : foto.urls.mini;
}

/** Médias da próxima e da anterior, para baixar antes de a pessoa passar de foto (a próxima primeiro). */
export function fotosParaAdiantar(fotos: Foto[], i: number): string[] {
  return [fotos[i + 1], i > 0 ? fotos[i - 1] : undefined]
    .filter((f): f is Foto => f !== undefined && i < fotos.length)
    .map((f) => f.urls.media);
}

/** Largura dividida pela altura; 1 quando o tamanho não é conhecido. */
export function proporcaoFoto(foto: Foto): number {
  return foto.largura > 0 && foto.altura > 0 ? foto.largura / foto.altura : 1;
}
