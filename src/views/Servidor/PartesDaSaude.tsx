import type { ReactNode } from 'react';
import { Box, Stack } from '@mui/material';
import { StatusPill } from '../../components/ui/StatusPill';
import type { Tone } from '../../styles/tokens';
import type { AlertaDisco, SaudeDisco, ServidorDisco } from '../../types/servidor';
import { Barra } from './PartesDoAgora';
import { bytes, tomTemperaturaDisco } from './formatos';
import {
  inteiro,
  prefixoDoAlerta,
  temperaturaAgora,
  textoDaReserva,
  textoDaTemperaturaDaVida,
  textoDoLimite,
  tomDoDesgaste,
} from './saudeDoDisco';

type Nvme = NonNullable<SaudeDisco['nvme']>;

const PORCENTO = 100;

export function Dado({ rotulo, valor, tom }: Readonly<{ rotulo: string; valor: ReactNode; tom?: Tone }>) {
  return (
    <Stack direction="row" spacing={1} sx={{ justifyContent: 'space-between', fontSize: '0.8125rem' }}>
      <Box component="span" sx={{ color: 'text.secondary' }}>
        {rotulo}
      </Box>
      <Box component="span" sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums', textAlign: 'right' }}>
        {tom ? (
          <StatusPill size="sm" tone={tom}>
            {valor}
          </StatusPill>
        ) : (
          valor
        )}
      </Box>
    </Stack>
  );
}

export function Contador({
  rotulo,
  valor,
  tomSeMaior,
}: Readonly<{ rotulo: string; valor: number | null; tomSeMaior: Tone }>) {
  if (valor === null) return null;
  return <Dado rotulo={rotulo} valor={inteiro(valor)} tom={valor > 0 ? tomSeMaior : 'success'} />;
}

export function Temperatura({ disco, s }: Readonly<{ disco: ServidorDisco; s: SaudeDisco }>) {
  const limite = s.temperaturaLimite;
  return (
    <Stack spacing={0.5}>
      <Dado
        rotulo="Temperatura agora"
        valor={temperaturaAgora(disco)}
        tom={disco.temperatura !== null ? tomTemperaturaDisco(disco.temperatura, disco.tipo) : 'neutral'}
      />
      {limite !== null && disco.temperatura !== null && (
        <Barra
          valor={(PORCENTO * disco.temperatura) / (s.temperaturaLimiteAbsoluto ?? limite)}
          tom={tomTemperaturaDisco(disco.temperatura, disco.tipo)}
        />
      )}
      {limite !== null && <Dado rotulo="Limite do fabricante" valor={textoDoLimite(s)} />}
      {(s.temperaturaMinVida !== null || s.temperaturaMaxVida !== null) && (
        <Dado rotulo="Mín / máx da vida" valor={textoDaTemperaturaDaVida(s)} />
      )}
      {s.vezesAcimaLimite !== null && (
        <Contador rotulo="Vezes acima do limite" valor={s.vezesAcimaLimite} tomSeMaior="warning" />
      )}
    </Stack>
  );
}

export function AlertasDoDisco({ alertas }: Readonly<{ alertas: AlertaDisco[] }>) {
  return (
    <Stack component="ul" spacing={0.5} sx={{ m: 0, pl: 0, listStyle: 'none' }}>
      {alertas.map((a) => (
        <Stack
          component="li"
          key={a.mensagem}
          direction="row"
          spacing={0.75}
          sx={{ alignItems: 'flex-start', fontSize: '0.8125rem' }}
        >
          <Box
            aria-hidden
            sx={(t) => ({
              mt: '6px',
              width: 8,
              height: 8,
              flexShrink: 0,
              borderRadius: '50%',
              bgcolor:
                a.nivel === 'critico'
                  ? t.palette.error.main
                  : a.nivel === 'atencao'
                    ? t.palette.warning.main
                    : t.palette.grey[400],
            })}
          />
          <Box component="span">
            <Box
              component="span"
              sx={{
                position: 'absolute',
                width: '1px',
                height: '1px',
                overflow: 'hidden',
                clip: 'rect(0 0 0 0)',
              }}
            >
              {prefixoDoAlerta(a.nivel)}
            </Box>
            {a.mensagem}
          </Box>
        </Stack>
      ))}
    </Stack>
  );
}

export function DadosDoNvme({ nvme }: Readonly<{ nvme: Nvme }>) {
  return (
    <>
      {nvme.desgaste !== null && (
        <Dado rotulo="Vida útil usada" valor={`${nvme.desgaste}%`} tom={tomDoDesgaste(nvme.desgaste)} />
      )}
      {nvme.reservaDisponivel !== null && <Dado rotulo="Reserva de blocos" valor={textoDaReserva(nvme)} />}
      <Contador rotulo="Erros de mídia" valor={nvme.errosMidia} tomSeMaior="error" />
      {nvme.bytesEscritos !== null && (
        <Dado rotulo="Escrito / lido na vida" valor={`${bytes(nvme.bytesEscritos)} / ${bytes(nvme.bytesLidos)}`} />
      )}
      <Contador rotulo="Minutos acima do aviso" valor={nvme.minutosAcimaAviso} tomSeMaior="warning" />
      <Contador rotulo="Minutos acima do crítico" valor={nvme.minutosAcimaCritico} tomSeMaior="error" />
      {nvme.desligamentosInesperados !== null && (
        <Dado rotulo="Desligamentos sem aviso" valor={inteiro(nvme.desligamentosInesperados)} />
      )}
    </>
  );
}
