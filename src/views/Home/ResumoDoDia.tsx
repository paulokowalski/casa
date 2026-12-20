import { useState, type ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Checkbox, FormControlLabel, Link, Skeleton, Typography, Stack } from '@mui/material';
import WbSunnyOutlinedIcon from '@mui/icons-material/WbSunnyOutlined';
import ShowChartIcon from '@mui/icons-material/ShowChart';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import DirectionsCarFilledOutlinedIcon from '@mui/icons-material/DirectionsCarFilledOutlined';
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import DnsOutlinedIcon from '@mui/icons-material/DnsOutlined';
import WifiOutlinedIcon from '@mui/icons-material/WifiOutlined';
import FlightOutlinedIcon from '@mui/icons-material/FlightOutlined';
import SellOutlinedIcon from '@mui/icons-material/SellOutlined';
import ChildCareOutlinedIcon from '@mui/icons-material/ChildCareOutlined';
import EventNoteOutlinedIcon from '@mui/icons-material/EventNoteOutlined';
import { SectionCard } from '../../components/ui/SectionCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { IconBadge } from '../../components/ui/IconBadge';
import { StatusPill } from '../../components/ui/StatusPill';
import { animacao, type Tone, cascata } from '../../styles/tokens';
import { Grade } from '../../components/ui/Grade';
import { PRIORIDADE } from '../../lib/prioridadeDosAvisos';
import { type InsightDia } from '../../types/avisos';
import { mensagemDoErro } from '../../utils/erros';

const ICONES: Record<InsightDia['icone'], ReactNode> = {
  sol: <WbSunnyOutlinedIcon />,
  grafico: <ShowChartIcon />,
  dolar: <AttachMoneyIcon />,
  carro: <DirectionsCarFilledOutlinedIcon />,
  trofeu: <EmojiEventsOutlinedIcon />,
  conta: <ReceiptLongOutlinedIcon />,
  cartao: <CreditCardOutlinedIcon />,
  dica: <LightbulbOutlinedIcon />,
  servidor: <DnsOutlinedIcon />,
  internet: <WifiOutlinedIcon />,
  aviao: <FlightOutlinedIcon />,
  etiqueta: <SellOutlinedIcon />,
  crianca: <ChildCareOutlinedIcon />,
  agenda: <EventNoteOutlinedIcon />,
};
const VISIVEIS = 6;
const TOM: Record<InsightDia['tom'], Tone> = { bom: 'success', ruim: 'error', neutro: 'neutral', info: 'warning' };

export function ResumoDoDia({
  insights,
  carregando,
  aoResolver,
}: Readonly<{ insights: InsightDia[]; carregando: boolean; aoResolver: () => void }>) {
  const [todos, setTodos] = useState(false);
  const [resolvendo, setResolvendo] = useState<string | null>(null);
  const [erroAcao, setErroAcao] = useState<{ id: string; mensagem: string } | null>(null);
  const resolver = (i: InsightDia) => {
    if (!i.acao) return;
    setResolvendo(i.id);
    setErroAcao(null);
    i.acao
      .executar()
      .then(aoResolver)
      .catch((e: unknown) => setErroAcao({ id: i.id, mensagem: mensagemDoErro(e, 'Não foi possível salvar.') }))
      .finally(() => setResolvendo(null));
  };
  const urgentes = insights.filter((i) => i.prioridade === PRIORIDADE.urgente).length;
  const mostrados = todos ? insights : insights.slice(0, VISIVEIS);
  return (
    <SectionCard
      title="Resumo do dia"
      action={
        urgentes > 0 ? (
          <StatusPill tone="error">
            {urgentes} {urgentes === 1 ? 'pede atenção' : 'pedem atenção'}
          </StatusPill>
        ) : insights.length > 0 ? (
          <StatusPill>{insights.length} avisos</StatusPill>
        ) : undefined
      }
      sx={{ height: '100%' }}
    >
      {carregando && insights.length === 0 ? (
        <Stack spacing={1.5}>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} variant="rounded" height={48} />
          ))}
        </Stack>
      ) : insights.length === 0 ? (
        <EmptyState message="Nada pedindo atenção hoje." compact />
      ) : (
        <>
          <Grade component="ul" colunas={{ xs: 1, lg: 2 }} sx={{ listStyle: 'none', m: 0, p: 0, columnGap: 4 }}>
            {mostrados.map((i, idx) => (
              <Box
                component="li"
                key={i.id}
                sx={{
                  display: 'flex',
                  gap: 1.5,
                  py: 1.5,
                  animation: animacao.entrada,
                  ...cascata(60),
                  borderTop: { xs: idx === 0 ? 0 : 1, lg: idx < 2 ? 0 : 1 },
                  borderColor: 'divider',
                  '&:first-of-type': { pt: 0 },
                  '&:nth-of-type(2)': { pt: { lg: 0 } },
                }}
              >
                <IconBadge tone={TOM[i.tom]}>{ICONES[i.icone]}</IconBadge>
                <Box sx={{ minWidth: 0 }}>
                  {i.link ? (
                    <Link
                      component={RouterLink}
                      to={i.link}
                      underline="hover"
                      color="inherit"
                      sx={{ fontWeight: 600, display: 'block' }}
                    >
                      {i.titulo}
                    </Link>
                  ) : (
                    <Typography sx={{ fontWeight: 600 }}>{i.titulo}</Typography>
                  )}
                  {i.prioridade === PRIORIDADE.urgente && (
                    <Box sx={{ mt: 0.5 }}>
                      <StatusPill size="sm" tone="error">
                        atenção
                      </StatusPill>
                    </Box>
                  )}
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                    {i.texto}
                  </Typography>
                  {i.acao && (
                    <FormControlLabel
                      sx={{ mt: 0.25, ml: -1 }}
                      control={
                        <Checkbox
                          size="small"
                          checked={resolvendo === i.id}
                          disabled={resolvendo !== null}
                          onChange={() => resolver(i)}
                        />
                      }
                      label={<Typography variant="body2">{i.acao.rotulo}</Typography>}
                    />
                  )}
                  {erroAcao?.id === i.id && (
                    <Typography variant="caption" color="error" component="p">
                      {erroAcao.mensagem}
                    </Typography>
                  )}
                </Box>
              </Box>
            ))}
          </Grade>
          {insights.length > VISIVEIS && (
            <Button size="small" onClick={() => setTodos((t) => !t)} sx={{ mt: 1 }}>
              {todos ? 'Mostrar menos' : `Mostrar mais ${insights.length - VISIVEIS}`}
            </Button>
          )}
        </>
      )}
    </SectionCard>
  );
}
