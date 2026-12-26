import { useState } from 'react';
import { Secao } from './Secao';
import { Processos } from './Processos';
import { Internet } from './Internet';
import { Ventilacao } from './Ventilacao';
import { Pihole } from './pihole';
import { useDadosDoServidor } from './useDadosDoServidor';
import { useSearchParams } from 'react-router-dom';
import { IconButton, Tab, Tabs, TextField } from '@mui/material';
import { Dica } from '../../components/ui/Dica';
import RefreshIcon from '@mui/icons-material/Refresh';
import { PageHeader } from '../../components/ui/PageHeader';
import { Agora } from './Agora';
import { SaudeDiscos } from './SaudeDiscos';
import { HistoricoDia } from './HistoricoDia';
import { HistoricoDiscos } from './HistoricoDiscos';
import { TabelaDias } from './TabelaDias';
import { Host } from './Host';
import { isoLocal } from './formatos';
import { AvisosDosDiscos } from './AvisosDosDiscos';
import { avisosDosDiscos, resumoDosDiscos } from './discosDoServidor';
import { infoDosDiscos, lidoAgora, lidoPeloHost, subtituloDoServidor, tituloDoDia } from './textosDoServidor';
import { CorpoDaTela } from '../../components/ui/Coluna';

const ABAS = [
  { id: 'geral', rotulo: 'Visão geral' },
  { id: 'internet', rotulo: 'Internet' },
  { id: 'pihole', rotulo: 'Pi-hole' },
  { id: 'discos', rotulo: 'Discos' },
  { id: 'ventilacao', rotulo: 'Ventilação' },
  { id: 'processos', rotulo: 'Processos' },
  { id: 'sistema', rotulo: 'Sistema' },
  { id: 'historico', rotulo: 'Histórico' },
] as const;
type Aba = (typeof ABAS)[number]['id'];

export function ServidorView() {
  const hoje = isoLocal(new Date());
  const [data, setData] = useState(hoje);
  const [params, setParams] = useSearchParams();
  const aba: Aba = ABAS.find((a) => a.id === params.get('aba'))?.id ?? 'geral';
  const irPara = (v: Aba) =>
    setParams(
      (p) => {
        if (v === 'geral') p.delete('aba');
        else p.set('aba', v);
        return p;
      },
      { replace: true },
    );

  const {
    agora,
    carregandoAgora,
    erroAgora,
    host,
    carregandoHost,
    erroHost,
    eventos,
    erroEventos,
    lerEventos,
    previsoes,
    erroPrevisoes,
    dia,
    carregandoDia,
    dias,
    carregandoDias,
    erroHistorico,
    lerTudo,
  } = useDadosDoServidor(data);

  // as abas Internet, Pi-hole e Ventilação leem os próprios dados: o contador avisa que o botão foi apertado
  const [pedidoAtualizar, setPedidoAtualizar] = useState(0);
  const atualizarTudo = () => {
    lerTudo();
    setPedidoAtualizar((n) => n + 1);
  };

  const subtitulo = subtituloDoServidor(agora);

  const seletorDia = (
    <TextField
      size="small"
      type="date"
      label="Dia"
      value={data}
      onChange={(e) => e.target.value && setData(e.target.value)}
      slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: hoje } }}
      sx={{ width: 170 }}
    />
  );
  const infoAgora = lidoAgora(agora);
  const lidoHost = lidoPeloHost(host);
  const infoDiscos = infoDosDiscos(resumoDosDiscos(agora), infoAgora);
  const avisosDeDisco = <AvisosDosDiscos avisos={avisosDosDiscos(agora, previsoes, erroPrevisoes)} />;
  const doDia = tituloDoDia(data, hoje);

  return (
    <CorpoDaTela>
      <PageHeader
        section="Administração"
        title="Saúde do Servidor"
        subtitle={subtitulo}
        actions={
          <Dica title="Atualizar agora">
            <IconButton onClick={atualizarTudo} aria-label="Atualizar agora">
              <RefreshIcon />
            </IconButton>
          </Dica>
        }
      />

      <Tabs value={aba} onChange={(_e, v: Aba) => irPara(v)} variant="scrollable" sx={{ mt: { xs: -1, md: -1.5 } }}>
        {ABAS.map((a) => (
          <Tab key={a.id} value={a.id} label={a.rotulo} />
        ))}
      </Tabs>

      {aba === 'geral' && (
        <Secao id="geral" titulo="Agora" info={infoAgora} erro={erroAgora}>
          {avisosDeDisco}
          <Agora agora={agora} carregando={carregandoAgora} npuPct={host?.npu?.nucleosPct} />
        </Secao>
      )}

      {aba === 'internet' && (
        <Internet
          data={data}
          seletorDia={seletorDia}
          tituloDia={doDia}
          host={host}
          eventos={eventos}
          erroEventos={erroEventos}
          onLerEventos={lerEventos}
          pedidoAtualizar={pedidoAtualizar}
        />
      )}

      {aba === 'pihole' && <Pihole pedidoAtualizar={pedidoAtualizar} />}

      {aba === 'discos' && (
        <>
          <Secao id="discos-agora" titulo="Agora" info={infoDiscos} erro={erroAgora}>
            {avisosDeDisco}
            <SaudeDiscos discos={agora?.discos ?? []} carregando={carregandoAgora} />
          </Secao>
          <Secao id="discos-dia" titulo={doDia} acao={seletorDia} erro={erroHistorico}>
            <HistoricoDiscos dia={dia} carregando={carregandoDia} dias={dias} />
          </Secao>
        </>
      )}

      {aba === 'ventilacao' && (
        <Ventilacao
          data={data}
          seletorDia={seletorDia}
          tituloDia={doDia}
          onSelecionarDia={setData}
          discos={agora?.discos ?? []}
          pedidoAtualizar={pedidoAtualizar}
        />
      )}

      {aba === 'processos' && <Processos pedidoAtualizar={pedidoAtualizar} />}

      {aba === 'sistema' && (
        <Secao id="sistema" titulo="Sistema" info={lidoHost} erro={erroHost}>
          <Host
            host={host}
            carregando={carregandoHost}
            eventos={eventos}
            erroEventos={erroEventos}
            onLerEventos={lerEventos}
          />
        </Secao>
      )}

      {aba === 'historico' && (
        <>
          <Secao id="historico-dia" titulo={doDia} acao={seletorDia} erro={erroHistorico}>
            <HistoricoDia dia={dia} carregando={carregandoDia} />
          </Secao>
          <TabelaDias dias={dias} carregando={carregandoDias} selecionado={data} onSelecionar={setData} />
        </>
      )}
    </CorpoDaTela>
  );
}
