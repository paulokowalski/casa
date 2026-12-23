import { Alert, IconButton, Stack, TextField } from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { SectionCard } from '../../components/ui/SectionCard';
import { diaVizinho } from './apoio';
import { Escolha } from './Escolha';
import {
  ATALHOS_DE_DIAS,
  atalhoDoPeriodo,
  ehMes,
  ehUmDia,
  mesAte,
  mesVizinho,
  type Periodo,
  ultimosDias,
} from './filtroDePeriodo';

const ESTE_MES = 'mes';
const OPCOES: [string, string][] = [
  ...ATALHOS_DE_DIAS.map((dias): [string, string] => [String(dias), dias === 1 ? 'Hoje' : `${dias} dias`]),
  [ESTE_MES, 'Este mês'],
];

interface SetasProps {
  anterior: string;
  proximo: string;
  noFim: boolean;
  aoAndar: (delta: 1 | -1) => void;
}

function Setas({ anterior, proximo, noFim, aoAndar }: Readonly<SetasProps>) {
  return (
    <>
      <IconButton aria-label={anterior} onClick={() => aoAndar(-1)}>
        <ChevronLeftIcon />
      </IconButton>
      <IconButton aria-label={proximo} disabled={noFim} onClick={() => aoAndar(1)}>
        <ChevronRightIcon />
      </IconButton>
    </>
  );
}

interface CampoDeDataProps {
  rotulo: string;
  valor: string;
  hoje: string;
  aoMudar: (data: string) => void;
}

function CampoDeData({ rotulo, valor, hoje, aoMudar }: Readonly<CampoDeDataProps>) {
  return (
    <TextField
      size="small"
      type="date"
      label={rotulo}
      value={valor}
      onChange={(e) => e.target.value && aoMudar(e.target.value)}
      slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: hoje } }}
      sx={{ flex: { xs: 1, sm: 'none' }, width: { sm: 170 }, minWidth: 0 }}
    />
  );
}

interface FiltroDePeriodoProps {
  periodo: Periodo;
  hoje: string;
  erro: string | null;
  aoMudar: (periodo: Periodo) => void;
}

export function FiltroDePeriodo({ periodo, hoje, erro, aoMudar }: Readonly<FiltroDePeriodoProps>) {
  const atalho = atalhoDoPeriodo(periodo, hoje);
  const noFim = periodo.ate >= hoje;
  const andarUmDia = (delta: 1 | -1) => {
    const data = diaVizinho(periodo.de, delta);
    aoMudar({ de: data, ate: data });
  };
  return (
    <SectionCard>
      <Stack spacing={1.5} role="group" aria-label="Período">
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between', flexWrap: { sm: 'wrap' }, rowGap: 1.5 }}
        >
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <CampoDeData rotulo="De" valor={periodo.de} hoje={hoje} aoMudar={(de) => aoMudar({ ...periodo, de })} />
            <CampoDeData rotulo="Até" valor={periodo.ate} hoje={hoje} aoMudar={(ate) => aoMudar({ ...periodo, ate })} />
          </Stack>
          <Stack direction="row" sx={{ alignItems: 'center', minWidth: 0 }}>
            <Escolha
              rotulo="Atalhos do período"
              valor={atalho === null ? null : String(atalho)}
              opcoes={OPCOES}
              aoMudar={(escolhido) =>
                aoMudar(escolhido === ESTE_MES ? mesAte(hoje) : ultimosDias(Number(escolhido), hoje))
              }
            />
            {ehUmDia(periodo) && (
              <Setas anterior="Dia anterior" proximo="Próximo dia" noFim={noFim} aoAndar={andarUmDia} />
            )}
            {ehMes(periodo, hoje) && (
              <Setas
                anterior="Mês anterior"
                proximo="Próximo mês"
                noFim={noFim}
                aoAndar={(delta) => aoMudar(mesVizinho(periodo, delta, hoje))}
              />
            )}
          </Stack>
        </Stack>
        {erro && <Alert severity="warning">{erro}</Alert>}
      </Stack>
    </SectionCard>
  );
}
