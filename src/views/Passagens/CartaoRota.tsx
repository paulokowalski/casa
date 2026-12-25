import AirplaneTicketIcon from '@mui/icons-material/AirplaneTicketOutlined';
import { FichaDeCampos } from '../../components/ui/FichaDeCampos';
import { MenuDoMonitorado } from '../../components/monitoramento/MenuDoMonitorado';
import { CartaoMonitorado } from '../../components/monitoramento/Monitorados';
import { ResumoDePrecos } from '../../components/monitoramento/ResumoDePrecos';
import { ValeComprar } from '../../components/monitoramento/ValeComprar';
import { diasAte } from '../../lib/avisos/comum';
import type { RotaPassagem, SeriePreco } from '../../types/passagens';
import { brl, fichaDaRota, idDoCartao, resumoDaRota } from './apoio';
import { GraficoDaRota } from './GraficoDaRota';
import { MelhoresDatas } from './MelhoresDatas';
import { TabelaSeries } from './TabelaSeries';
import { faltaParaAIda, rodapeDaMedia, rodapeDoAgora, rodapeDoMenor, subtituloDaRota } from './telaDePassagens';

export interface AcoesRota {
  onEditar: (r: RotaPassagem) => void;
  onPausar: (r: RotaPassagem) => void;
  onRemover: (r: RotaPassagem) => void;
  onComprei: (r: RotaPassagem, trecho?: SeriePreco) => void;
}

export function MenuRota({
  rota,
  onEditar,
  onPausar,
  onRemover,
  onComprei,
}: Readonly<{ rota: RotaPassagem } & AcoesRota>) {
  return (
    <MenuDoMonitorado
      rotulo={`Ações da rota ${rota.nome}`}
      ativo={rota.ativa}
      rotuloExcluir="Remover"
      primeiras={[
        { rotulo: 'Comprei', icone: <AirplaneTicketIcon fontSize="small" />, onClick: () => onComprei(rota) },
      ]}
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

  return (
    <CartaoMonitorado
      id={idDoCartao(rota.id)}
      titulo={rota.nome}
      subtitulo={subtituloDaRota(rota)}
      menu={<MenuRota rota={rota} {...acoes} />}
      ficha={<FichaDeCampos itens={fichaDaRota(rota)} />}
      semBuscas={series.length === 0 ? 'Ainda sem buscas para esta rota.' : null}
    >
      <ValeComprar
        precoAlvo={rota.precoAlvo}
        trintaDias={rota.trintaDias}
        agora={agora?.ultimo.preco ?? null}
        formatar={brl}
        complemento={faltaParaAIda(rota.primeiraIda ? diasAte(rota.primeiraIda) : null)}
      />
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
      {rota.janela && <MelhoresDatas series={series} />}
      <GraficoDaRota rota={rota} series={series} porDia={porDia} />
      <TabelaSeries series={series} onComprei={(trecho) => acoes.onComprei(rota, trecho)} />
    </CartaoMonitorado>
  );
}
