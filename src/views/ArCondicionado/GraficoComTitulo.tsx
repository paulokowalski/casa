import type { ReactNode } from 'react';
import { Box } from '@mui/material';
import { ResponsiveContainer } from 'recharts';
import { SectionCard } from '../../components/ui/SectionCard';

export function GraficoComTitulo({
  titulo,
  subtitulo,
  children,
}: Readonly<{ titulo: string; subtitulo: string; children: ReactNode }>) {
  return (
    <SectionCard title={titulo} subtitle={subtitulo}>
      <Box sx={{ height: { xs: 220, md: 260 } }} role="img" aria-label={titulo}>
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </Box>
    </SectionCard>
  );
}
