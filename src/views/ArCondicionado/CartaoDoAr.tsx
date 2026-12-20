import { useState } from 'react';
import { Alert, Box, Button, Collapse, IconButton, Stack, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import { SectionCard } from '../../components/ui/SectionCard';
import { StatusPill } from '../../components/ui/StatusPill';
import { tones } from '../../styles/tokens';
import { arCondicionadoService } from '../../services/arCondicionado';
import type { ArAparelho, ArComando } from '../../types/arCondicionado';
import {
  esforcoDoCompressor,
  modoLegivel,
  proximaTemperatura,
  resumoDeHoje,
  rotuloDoEsforco,
  type TemperaturaPendente,
  watts,
} from './apoio';
import { grauOuTraco } from './rotulos';
import { DetalhesDoAr } from './DetalhesDoAr';
import { mensagemDoErro } from '../../utils/erros';

interface ControleProps {
  a: ArAparelho;
  enviando: boolean;
  mudar: (passo: number) => void;
}

function ControleDaTemperatura({ a, enviando, mudar }: Readonly<ControleProps>) {
  return (
    <Stack direction="row" sx={{ alignItems: 'center', border: 1, borderColor: 'divider', borderRadius: 999, p: 0.25 }}>
      <IconButton aria-label={`Baixar temperatura de ${a.nome}`} disabled={enviando} onClick={() => mudar(-1)}>
        <RemoveIcon />
      </IconButton>
      <Box sx={{ textAlign: 'center', minWidth: 64 }}>
        <Typography variant="caption" sx={{ display: 'block', lineHeight: 1.2 }}>
          Ajustado
        </Typography>
        <Typography variant="subtitle1" component="span" sx={{ fontWeight: 600 }}>
          {grauOuTraco(a.ajustado)}
        </Typography>
      </Box>
      <IconButton aria-label={`Subir temperatura de ${a.nome}`} disabled={enviando} onClick={() => mudar(1)}>
        <AddIcon />
      </IconButton>
    </Stack>
  );
}

function MedidorDoEsforco({ a }: Readonly<{ a: ArAparelho }>) {
  const esforco = esforcoDoCompressor(a.esforco);
  return (
    <Box>
      <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
        <Typography variant="caption">Esforço do compressor</Typography>
        <Typography variant="caption" sx={{ fontWeight: 600, color: tones[esforco.tom].fg }}>
          {rotuloDoEsforco(esforco.rotulo, a.minutosNoMaximo)}
        </Typography>
      </Stack>
      <Box
        role="meter"
        aria-label={`Esforço do compressor de ${a.nome}`}
        aria-valuenow={esforco.percentual}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={esforco.rotulo}
        sx={{ height: 6, borderRadius: 1, bgcolor: 'action.hover', overflow: 'hidden', mt: 0.5 }}
      >
        <Box sx={{ height: '100%', width: `${esforco.percentual}%`, bgcolor: tones[esforco.tom].solid }} />
      </Box>
    </Box>
  );
}

export function CartaoDoAr({ a, tarifa, aoEnviar }: Readonly<{ a: ArAparelho; tarifa: number; aoEnviar: () => void }>) {
  const [enviando, setEnviando] = useState(false);
  const [retorno, setRetorno] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendente, setPendente] = useState<TemperaturaPendente | null>(null);
  const [detalhes, setDetalhes] = useState(false);
  const enviar = (c: Omit<ArComando, 'aparelho'>) => {
    setEnviando(true);
    arCondicionadoService
      .comando({ aparelho: a.aparelho, ...c })
      .then(() => {
        if (c.temperatura !== undefined) setPendente({ de: a.ajustado, valor: c.temperatura });
        setRetorno({ ok: true, texto: 'Comando enviado. A leitura atualiza em até 1 minuto.' });
        aoEnviar();
      })
      .catch((e: unknown) => setRetorno({ ok: false, texto: mensagemDoErro(e) }))
      .finally(() => setEnviando(false));
  };
  const temperatura = (passo: number) =>
    enviar({ acao: 'TEMPERATURA', temperatura: proximaTemperatura(a.ajustado, pendente, passo) });
  const idDetalhes = `detalhes-${a.aparelho}`;
  return (
    <SectionCard
      title={a.nome}
      action={<StatusPill tone={a.ligado ? 'brand' : 'neutral'}>{modoLegivel(a.modo)}</StatusPill>}
    >
      <Stack spacing={2} aria-label={`Situação de ${a.nome}`} role="group">
        <Stack spacing={2} role="group" aria-label={`Comandos de ${a.nome}`}>
          <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <Box>
              <Typography variant="caption">Ambiente</Typography>
              <Typography variant="h2" component="p">
                {grauOuTraco(a.ambiente)}
              </Typography>
            </Box>
            {a.potencia !== null && (
              <Box role="group" aria-label="Potência agora">
                <Typography variant="caption">Potência agora</Typography>
                <Typography variant="h4" component="p">
                  {watts(a.potencia)}
                </Typography>
              </Box>
            )}
            <ControleDaTemperatura a={a} enviando={enviando} mudar={temperatura} />
          </Stack>

          <MedidorDoEsforco a={a} />

          <Typography variant="body2" color="text.secondary">
            Hoje:{' '}
            <Box component="strong" sx={{ color: 'text.primary' }}>
              {resumoDeHoje(a.minutosLigadoHoje, a.kwhHoje, a.desatualizado, tarifa)}
            </Box>
          </Typography>

          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
            <Button
              variant={a.ligado ? 'outlined' : 'contained'}
              disabled={enviando}
              onClick={() => enviar({ acao: a.ligado ? 'DESLIGAR' : 'LIGAR' })}
            >
              {a.ligado ? 'Desligar' : 'Ligar'}
            </Button>
            <Button
              aria-expanded={detalhes}
              aria-controls={idDetalhes}
              onClick={() => setDetalhes(!detalhes)}
              endIcon={
                <ExpandMoreRoundedIcon sx={{ transform: detalhes ? 'rotate(180deg)' : 'none', transition: '0.2s' }} />
              }
            >
              Detalhes
            </Button>
          </Stack>

          {retorno && (
            <Alert severity={retorno.ok ? 'success' : 'warning'} onClose={() => setRetorno(null)}>
              {retorno.texto}
            </Alert>
          )}

          <Collapse in={detalhes} id={idDetalhes}>
            <DetalhesDoAr a={a} enviando={enviando} enviar={enviar} aoGravarEtiqueta={aoEnviar} />
          </Collapse>
        </Stack>
      </Stack>
    </SectionCard>
  );
}
