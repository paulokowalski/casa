import { Box, Skeleton, Stack, Typography } from '@mui/material';
import { SectionCard } from '../../components/ui/SectionCard';
import { StatusPill } from '../../components/ui/StatusPill';
import { EmptyState } from '../../components/ui/EmptyState';
import type { ServidorAgora } from '../../types/servidor';
import { graus, taxa, tomTemperatura } from './formatos';
import { Linha } from './PartesDoAgora';

interface CartaoProps {
  agora: ServidorAgora | null;
  semDados: boolean;
}

export function CartaoDeTemperaturas({ agora, semDados }: Readonly<CartaoProps>) {
  return (
    <SectionCard title="Temperaturas" subtitle="Sensores térmicos da placa">
      {semDados ? (
        <Skeleton variant="rounded" height={180} />
      ) : agora && agora.temperaturas.length > 0 ? (
        <Stack spacing={1}>
          {agora.temperaturas.map((t) => (
            <Box
              key={t.sensor}
              sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8125rem' }}
            >
              <Box component="span" sx={{ color: 'text.secondary' }}>
                {t.sensor}
              </Box>
              <StatusPill tone={tomTemperatura(t.celsius)} size="sm">
                {graus(t.celsius)}
              </StatusPill>
            </Box>
          ))}
        </Stack>
      ) : (
        <EmptyState message="Nenhum sensor de temperatura encontrado." compact />
      )}
    </SectionCard>
  );
}

export function CartaoDeRedeEDisco({ agora, semDados }: Readonly<CartaoProps>) {
  return (
    <SectionCard title="Rede e disco" subtitle="Tráfego neste momento">
      {semDados ? (
        <Skeleton variant="rounded" height={180} />
      ) : (
        <Stack spacing={1.25}>
          {agora?.rede.map((r) => (
            <Box key={r.interfaceRede}>
              <Typography variant="caption" component="p" sx={{ mb: 0.25 }}>
                {r.interfaceRede}
              </Typography>
              <Linha rotulo="↓ Recebendo" valor={taxa(r.recebidaBps)} />
              <Linha rotulo="↑ Enviando" valor={taxa(r.enviadaBps)} />
            </Box>
          ))}
          <Box>
            <Typography variant="caption" component="p" sx={{ mb: 0.25 }}>
              Discos
            </Typography>
            <Linha rotulo="Leitura" valor={taxa(agora?.discoIo.leituraBps)} />
            <Linha rotulo="Escrita" valor={taxa(agora?.discoIo.escritaBps)} />
          </Box>
        </Stack>
      )}
    </SectionCard>
  );
}
