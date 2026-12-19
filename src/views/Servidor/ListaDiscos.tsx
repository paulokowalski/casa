import { Box, Stack } from '@mui/material';
import { StatusPill } from '../../components/ui/StatusPill';
import { EmptyState } from '../../components/ui/EmptyState';
import type { ServidorDisco } from '../../types/servidor';
import { bytes, graus, pct, tomTemperaturaDisco, tomUso } from './formatos';
import { Barra, Linha } from './PartesDoAgora';

function TemperaturaDisco({ disco, doDia }: Readonly<{ disco: ServidorDisco; doDia?: boolean }>) {
  const valor = doDia ? disco.temperaturaMax : disco.temperatura;
  if (valor !== null && valor !== undefined) {
    return (
      <StatusPill
        size="sm"
        tone={tomTemperaturaDisco(valor, disco.tipo)}
        title={doDia ? `Média do dia ${graus(disco.temperaturaMedia)}` : (disco.modelo ?? undefined)}
      >
        {doDia ? 'máx ' : ''}
        {graus(valor)}
      </StatusPill>
    );
  }
  if (!doDia && disco.estadoTemperatura === 'repouso') {
    return (
      <StatusPill size="sm" tone="neutral" title="Disco parado; não foi acordado só para ler a temperatura">
        em repouso
      </StatusPill>
    );
  }
  return null;
}

export function ListaDiscos({ discos, doDia }: Readonly<{ discos: ServidorDisco[]; doDia?: boolean }>) {
  if (discos.length === 0) return <EmptyState message="Nenhum disco medido." compact />;
  return (
    <Stack spacing={1.5}>
      {discos.map((d) => (
        <Linha
          key={d.nome}
          rotulo={
            <Box
              component="span"
              sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}
              title={d.modelo ?? undefined}
            >
              {d.nome}
              <TemperaturaDisco disco={d} doDia={doDia} />
            </Box>
          }
          valor={
            <>
              {pct(d.pct)}{' '}
              <Box component="span" sx={{ color: 'text.secondary', fontWeight: 400 }}>
                · {bytes(d.usado)} de {bytes(d.total)}
              </Box>
            </>
          }
        >
          <Barra valor={d.pct} tom={tomUso(d.pct)} />
        </Linha>
      ))}
    </Stack>
  );
}
