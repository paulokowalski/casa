import { useCallback, useState } from 'react';
import { Alert, Box, Button, Collapse, Stack, Typography } from '@mui/material';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import { SectionCard } from '../../components/ui/SectionCard';
import { StatusPill } from '../../components/ui/StatusPill';
import { tones } from '../../styles/tokens';
import { arCondicionadoService } from '../../services/arCondicionado';
import type { ArAparelho, ArComando } from '../../types/arCondicionado';
import { esforcoDoCompressor, modoLegivel, rotuloDoEsforco, temperaturaAjustada, watts } from './apoio';
import { grauOuTraco } from './rotulos';
import { mostraDesligamento } from './desligamento';
import { DesligarSozinho } from './DesligarSozinho';
import { DetalhesDoAr } from './DetalhesDoAr';
import { textoDaSituacao, textoDeHoje } from './situacaoDoAr';
import { Termostato } from './Termostato';
import { useTemperatura } from './useTemperatura';
import { mensagemDoErro } from '../../utils/erros';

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

interface CartaoDoArProps {
  a: ArAparelho;
  tarifa: number;
  aoEnviar: () => void;
}

export function CartaoDoAr({ a, tarifa, aoEnviar }: Readonly<CartaoDoArProps>) {
  const [enviando, setEnviando] = useState(false);
  const [retorno, setRetorno] = useState<{ ok: boolean; texto: string } | null>(null);
  const [detalhes, setDetalhes] = useState(false);
  const mandar = useCallback(
    (c: Omit<ArComando, 'aparelho'>) =>
      arCondicionadoService.comando({ aparelho: a.aparelho, ...c }).then(
        () => {
          setRetorno({ ok: true, texto: 'Comando enviado. A leitura atualiza em até 1 minuto.' });
          aoEnviar();
        },
        (e: unknown) => {
          setRetorno({ ok: false, texto: mensagemDoErro(e) });
          throw e;
        },
      ),
    [a.aparelho, aoEnviar],
  );
  const mandarTemperatura = useCallback(
    (temperatura: number) => mandar({ acao: 'TEMPERATURA', temperatura }),
    [mandar],
  );
  const { ajustado, mudando, escolher, descartar } = useTemperatura(a.ajustado, mandarTemperatura);
  const enviar = (c: Omit<ArComando, 'aparelho'>) => {
    descartar();
    setEnviando(true);
    mandar(c)
      .catch(() => undefined)
      .finally(() => setEnviando(false));
  };
  const idDetalhes = `detalhes-${a.aparelho}`;
  return (
    <SectionCard
      title={a.nome}
      action={<StatusPill tone={a.ligado ? 'brand' : 'neutral'}>{modoLegivel(a.modo)}</StatusPill>}
    >
      <Stack spacing={2} aria-label={`Situação de ${a.nome}`} role="group">
        <Stack spacing={2} role="group" aria-label={`Comandos de ${a.nome}`}>
          <Termostato
            a={{ ...a, ajustado }}
            mudando={mudando}
            enviando={enviando}
            mudar={(passo) => escolher(temperaturaAjustada(ajustado, passo))}
          />
          <Box>
            <Typography variant="body2" sx={{ fontWeight: 500 }}>
              {textoDaSituacao(a)}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {textoDeHoje(a, tarifa)}
            </Typography>
          </Box>
          <Stack direction="row" spacing={2} sx={{ justifyContent: 'space-between' }}>
            <Box>
              <Typography variant="caption">Ambiente</Typography>
              <Typography variant="h4" component="p">
                {grauOuTraco(a.ambiente)}
              </Typography>
            </Box>
            {a.potencia !== null && (
              <Box role="group" aria-label="Potência agora" sx={{ textAlign: 'right' }}>
                <Typography variant="caption">Potência agora</Typography>
                <Typography variant="h4" component="p">
                  {watts(a.potencia)}
                </Typography>
              </Box>
            )}
          </Stack>

          <MedidorDoEsforco a={a} />

          {a.desatualizado && (
            <Typography variant="body2" color="text.secondary">
              Sem leitura recente
            </Typography>
          )}

          {mostraDesligamento(a) && <DesligarSozinho a={a} aoGravar={aoEnviar} />}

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
            <DetalhesDoAr a={a} enviando={enviando} enviar={enviar} aoGravar={aoEnviar} />
          </Collapse>
        </Stack>
      </Stack>
    </SectionCard>
  );
}
