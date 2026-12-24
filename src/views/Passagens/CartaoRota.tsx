import { useMemo } from 'react';
import { FichaDeCampos } from '../../components/ui/FichaDeCampos';
import { GraficoDePrecos } from '../../components/monitoramento/GraficoDePrecos';
import { MenuDoMonitorado } from '../../components/monitoramento/MenuDoMonitorado';
import { CartaoMonitorado } from '../../components/monitoramento/Monitorados';
import { ResumoDePrecos } from '../../components/monitoramento/ResumoDePrecos';
import type { RotaPassagem, SeriePreco } from '../../types/passagens';
import {
  TRECHOS_VISIVEIS,
  brl,
  chaveSerie,
  fichaDaRota,
  idDoCartao,
  maisBaratos,
  pontosDasSeries,
  resumoDaRota,
  rotuloSerie,
} from './apoio';
import { TabelaSeries } from './TabelaSeries';
import { rodapeDaMedia, rodapeDoAgora, rodapeDoMenor, subtituloDaRota } from './telaDePassagens';

export interface AcoesRota {
  onEditar: (r: RotaPassagem) => void;
  onPausar: (r: RotaPassagem) => void;
  onRemover: (r: RotaPassagem) => void;
}

export function MenuRota({ rota, onEditar, onPausar, onRemover }: Readonly<{ rota: RotaPassagem } & AcoesRota>) {
  return (
    <MenuDoMonitorado
      rotulo={`Ações da rota ${rota.nome}`}
      ativo={rota.ativa}
      rotuloExcluir="Remover"
      onEditar={() => onEditar(rota)}
      onPausar={rota.vencida ? undefined : () => onPausar(rota)}
      onExcluir={() => onRemover(rota)}
    />
  );
}

export function CartaoRota({
  rota,
  series,
  porDia,
  minimoDaMedia,
  ...acoes
}: Readonly<{ rota: RotaPassagem; series: SeriePreco[]; porDia: boolean; minimoDaMedia: number } & AcoesRota>) {
  const { agora, menor, daMedia } = resumoDaRota(series);
  const noGrafico = useMemo(() => maisBaratos(series).slice(0, TRECHOS_VISIVEIS), [series]);
  const pontos = useMemo(() => pontosDasSeries(noGrafico), [noGrafico]);
  const linhas = useMemo(() => noGrafico.map((s) => ({ chave: chaveSerie(s), rotulo: rotuloSerie(s) })), [noGrafico]);

  return (
    <CartaoMonitorado
      id={idDoCartao(rota.id)}
      titulo={rota.nome}
      subtitulo={subtituloDaRota(rota)}
      menu={<MenuRota rota={rota} {...acoes} />}
      ficha={<FichaDeCampos itens={fichaDaRota(rota)} />}
      semBuscas={series.length === 0 ? 'Ainda sem buscas para esta rota.' : null}
    >
      <ResumoDePrecos
        formatar={brl}
        agora={{
          valor: agora?.ultimo.preco ?? null,
          rodape: rodapeDoAgora(agora),
        }}
        menor={{
          valor: menor?.minimo.preco ?? null,
          rodape: rodapeDoMenor(menor),
        }}
        media={{
          rotulo: 'Média de 30 dias',
          valor: daMedia?.media ?? null,
          rodape: rodapeDaMedia(daMedia, minimoDaMedia),
        }}
        alvo={rota.precoAlvo}
      />
      <GraficoDePrecos dados={pontos} linhas={linhas} alvo={rota.precoAlvo} porDia={porDia} formatar={brl} />
      <TabelaSeries series={series} />
    </CartaoMonitorado>
  );
}
