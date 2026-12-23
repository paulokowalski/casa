import {
  Accordion,
  Button,
  AccordionDetails,
  AccordionSummary,
  Box,
  Checkbox,
  Chip,
  IconButton,
  LinearProgress,
  Stack,
  Typography,
} from '@mui/material';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import EditCalendarOutlinedIcon from '@mui/icons-material/EditCalendarOutlined';
import LightbulbOutlinedIcon from '@mui/icons-material/LightbulbOutlined';
import { cor } from './estilo';
import type { Area, FaixaMarcos, Marco } from '../../types/crescimento';
import {
  detalheDoAtingido,
  mostraBrincadeiras,
  podeMarcarAFase,
  progressoDaFaixa,
  SITUACAO_FAIXA,
} from './faixasDosMarcos';

const AREAS: Record<Area, { rotulo: string; cor: string; fundo: string }> = {
  MOTOR: { rotulo: 'Movimento', cor: cor.azulForte, fundo: cor.azulClaro },
  SOCIAL: { rotulo: 'Social', cor: cor.rosaForte, fundo: cor.rosaClaro },
  LINGUAGEM: { rotulo: 'Linguagem', cor: cor.lilasForte, fundo: cor.lilasClaro },
  COGNITIVO: { rotulo: 'Cognição', cor: cor.mentaForte, fundo: cor.mentaClaro },
};

interface AcoesDoMarco {
  podeEditar: boolean;
  ocupado: string | null;
  onAlternar: (marco: Marco) => void;
  onEditar: (marco: Marco) => void;
}

function LinhaDoMarco({ m, podeEditar, ocupado, onAlternar, onEditar }: Readonly<AcoesDoMarco & { m: Marco }>) {
  const a = AREAS[m.area];
  return (
    <Stack
      direction="row"
      spacing={1}
      sx={{
        alignItems: 'center',
        p: 0.5,
        borderRadius: 2,
        bgcolor: m.situacao === 'ATENCAO' ? cor.amareloClaro : 'transparent',
      }}
    >
      <Checkbox
        checked={m.situacao === 'ATINGIDO'}
        disabled={!podeEditar || ocupado === m.id}
        onChange={() => onAlternar(m)}
        slotProps={{ input: { 'aria-label': m.texto } }}
        sx={{ color: a.cor, '&.Mui-checked': { color: a.cor } }}
      />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body1" sx={{ color: cor.tinta }}>
          {m.texto}
        </Typography>
        <Typography variant="caption" sx={{ color: a.cor, fontWeight: 600 }}>
          {a.rotulo}
        </Typography>
        {m.situacao === 'ATINGIDO' && (
          <Typography variant="caption" sx={{ color: cor.tintaSuave }}>
            {detalheDoAtingido(m)}
          </Typography>
        )}
      </Box>
      {podeEditar && m.situacao === 'ATINGIDO' && (
        <IconButton size="small" aria-label={`Data e anotação de ${m.texto}`} onClick={() => onEditar(m)}>
          <EditCalendarOutlinedIcon fontSize="small" />
        </IconButton>
      )}
    </Stack>
  );
}

function CabecalhoDaFaixa({ f }: Readonly<{ f: FaixaMarcos }>) {
  return (
    <Box sx={{ flex: 1, minWidth: 0 }}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
        <Typography sx={{ fontWeight: 700 }}>{f.nome}</Typography>
        {SITUACAO_FAIXA[f.situacao] && (
          <Chip
            size="small"
            label={SITUACAO_FAIXA[f.situacao]}
            sx={{
              height: 20,
              bgcolor: f.situacao === 'ATUAL' ? cor.lilasClaro : 'transparent',
              color: f.situacao === 'ATUAL' ? cor.lilasForte : 'text.secondary',
            }}
          />
        )}
      </Stack>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 0.5, maxWidth: 260 }}>
        <LinearProgress
          variant="determinate"
          value={progressoDaFaixa(f)}
          sx={{
            flex: 1,
            height: 6,
            borderRadius: 3,
            bgcolor: cor.mentaClaro,
            '& .MuiLinearProgress-bar': { bgcolor: cor.mentaForte },
          }}
        />
        <Typography variant="caption">
          {f.atingidos}/{f.total}
        </Typography>
      </Stack>
    </Box>
  );
}

function Brincadeiras({ brincadeiras }: Readonly<{ brincadeiras: string[] }>) {
  return (
    <Box sx={{ mt: 1.5, p: 1.5, borderRadius: 3, bgcolor: cor.amareloClaro }}>
      <Typography variant="body2" sx={{ fontWeight: 700, display: 'flex', gap: 0.75, alignItems: 'center', mb: 0.5 }}>
        <LightbulbOutlinedIcon fontSize="small" sx={{ color: cor.amareloForte }} /> Para estimular
      </Typography>
      {brincadeiras.map((b) => (
        <Typography key={b} variant="body2" sx={{ color: cor.tinta }}>
          • {b}
        </Typography>
      ))}
    </Box>
  );
}

export function FaixaDosMarcos({
  f,
  aberta,
  onAbrir,
  onMarcarFase,
  ...acoes
}: Readonly<
  AcoesDoMarco & {
    f: FaixaMarcos;
    aberta: boolean;
    onAbrir: (id: string) => void;
    onMarcarFase: (faixa: FaixaMarcos) => void;
  }
>) {
  return (
    <Accordion
      expanded={aberta}
      onChange={(_e, exp) => onAbrir(exp ? f.id : '')}
      disableGutters
      sx={{
        mb: 1,
        borderRadius: '12px !important',
        border: `1px solid ${f.situacao === 'ATUAL' ? cor.lilas : cor.borda}`,
        '&::before': { display: 'none' },
        opacity: f.situacao === 'FUTURA' ? 0.7 : 1,
      }}
    >
      <AccordionSummary expandIcon={<ExpandMoreRoundedIcon />}>
        <CabecalhoDaFaixa f={f} />
      </AccordionSummary>
      <AccordionDetails sx={{ pt: 0 }}>
        <Stack spacing={0.5}>
          {f.marcos.map((m) => (
            <LinhaDoMarco key={m.id} m={m} {...acoes} />
          ))}
        </Stack>
        {acoes.podeEditar && podeMarcarAFase(f) && (
          <Button
            variant="outlined"
            size="small"
            onClick={() => onMarcarFase(f)}
            disabled={acoes.ocupado === f.id}
            sx={{ mt: 1.5, minHeight: 44 }}
          >
            Já fazia tudo desta fase
          </Button>
        )}
        {mostraBrincadeiras(f) && <Brincadeiras brincadeiras={f.brincadeiras} />}
      </AccordionDetails>
    </Accordion>
  );
}
