const DESTINOS_ESPECIAIS = new Set(['NENHUM', 'PROPRIO', 'TODOS']);
const INICIO_DE_TESTE = /^ *test\(\s*(?=['"`$])/gm;
const SO_CELULAR = /test\.skip\((info\.project\.name !== 'celular'|!isMobile)/;
const DEPENDE_DO_FORMATO = /isMobile|project\.name [!=]== '/;
const ARQUIVO_SO_DO_COMPUTADOR = 'test.skip(({ isMobile }) => isMobile';
const MARCA_DO_COMPUTADOR = "tag: '@computador'";

export function errosDoMapa(mapa, existentes) {
  const linhas = mapa
    .split('\n')
    .map((linha) => linha.trim())
    .filter((linha) => linha !== '' && !linha.startsWith('#'))
    .map((linha) => linha.split(/\s+/));
  const citados = new Set(linhas.flatMap(([, ...testes]) => testes).filter((teste) => !DESTINOS_ESPECIAIS.has(teste)));

  return [
    ...linhas.filter(([, ...testes]) => testes.length === 0).map(([padrao]) => `${padrao} está sem testes`),
    ...[...citados]
      .filter((teste) => !existentes.includes(teste))
      .map((teste) => `${teste} está no mapa, mas o teste não existe`),
    ...existentes.filter((teste) => !citados.has(teste)).map((teste) => `${teste} não está em nenhuma linha do mapa`),
  ];
}

export function linhasSemMarcaDoComputador(texto) {
  const inicios = [...texto.matchAll(INICIO_DE_TESTE)].map(({ index }) => index);
  const arquivoSoDoComputador = texto.slice(0, inicios[0]).includes(ARQUIVO_SO_DO_COMPUTADOR);

  return inicios
    .filter((inicio, i) => {
      const teste = texto.slice(inicio, inicios[i + 1]);
      const mudaNoComputador = (arquivoSoDoComputador || DEPENDE_DO_FORMATO.test(teste)) && !SO_CELULAR.test(teste);
      return mudaNoComputador && !teste.includes(MARCA_DO_COMPUTADOR);
    })
    .map((inicio) => texto.slice(0, inicio).split('\n').length);
}
