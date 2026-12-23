import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { Alert, Box, Skeleton, Stack } from '@mui/material';
import { PageHeader } from '../../components/ui/PageHeader';
import { EmptyState } from '../../components/ui/EmptyState';
import { CorpoDaTela } from '../../components/ui/Coluna';
import { arCondicionadoService } from '../../services/arCondicionado';
import type { ArAgora } from '../../types/arCondicionado';
import { Secao } from '../Servidor/Secao';
import { isoLocal } from '../Servidor/formatos';
import { useTarifa } from '../Home/painel/useTarifa';
import { Tarifa } from '../Home/Cambio';
import { ATUALIZAR_AGORA_MS, severidadeDoAlerta } from './apoio';
import { ehUmDia, erroDoPeriodo, type Periodo, ultimosDias } from './filtroDePeriodo';
import { CartaoDoAr } from './CartaoDoAr';
import { useLeitura } from './useLeitura';
import { Consumo } from './Consumo';
import { QuandoFicamLigados } from './QuandoFicamLigados';

function Alertas({ agora }: Readonly<{ agora: ArAgora }>) {
  if (agora.alertas.length === 0) return null;
  return (
    <Stack component="section" aria-label="Alertas" spacing={1}>
      {agora.alertas.map((al) => (
        <Alert key={al.aparelho + al.tipo} severity={severidadeDoAlerta(al.nivel)}>
          <strong>{al.titulo}</strong> {al.detalhe}
        </Alert>
      ))}
    </Stack>
  );
}

function Cartoes({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
        gap: 2,
        alignItems: 'start',
      }}
    >
      {children}
    </Box>
  );
}

export function ArCondicionadoView() {
  const lerAgora = useCallback(() => arCondicionadoService.agora(), []);
  const agora = useLeitura(lerAgora, ATUALIZAR_AGORA_MS);
  const [periodoEscolhido, setPeriodoEscolhido] = useState<Periodo | null>(null);
  const hoje = isoLocal(new Date());
  const periodo = periodoEscolhido ?? ultimosDias(1, hoje);
  const erroNoPeriodo = erroDoPeriodo(periodo, hoje);
  const mudarPeriodo = (novo: Periodo) => setPeriodoEscolhido(ehUmDia(novo) && novo.de === hoje ? null : novo);
  const { tarifa, setTarifa } = useTarifa(true);

  const aparelhos = useMemo(() => agora.valor?.aparelhos ?? [], [agora.valor]);
  const nomes = useMemo<[string, string][]>(() => aparelhos.map((a) => [a.aparelho, a.nome]), [aparelhos]);

  return (
    <CorpoDaTela>
      <PageHeader
        title="Ar-condicionado"
        subtitle="Leituras do Home Assistant a cada minuto"
        actions={<Tarifa tarifa={tarifa} setTarifa={setTarifa} />}
      />

      {agora.valor && <Alertas agora={agora.valor} />}

      <Secao id="ar-agora" titulo="Agora" erro={agora.erro}>
        {!agora.valor && !agora.erro && <Skeleton variant="rounded" height={180} />}
        {agora.valor && aparelhos.length === 0 && <EmptyState compact message="Nenhum ar enviou leitura ainda." />}
        {aparelhos.length > 0 && (
          <Cartoes>
            {aparelhos.map((a) => (
              <CartaoDoAr key={a.aparelho} a={a} tarifa={tarifa} aoEnviar={agora.atualizar} />
            ))}
          </Cartoes>
        )}
      </Secao>

      <Consumo
        periodo={periodo}
        erroDoPeriodo={erroNoPeriodo}
        hoje={hoje}
        aoMudarPeriodo={mudarPeriodo}
        nomes={nomes}
        tarifa={tarifa}
      />

      {!erroNoPeriodo && <QuandoFicamLigados periodo={periodo} hoje={hoje} />}
    </CorpoDaTela>
  );
}
