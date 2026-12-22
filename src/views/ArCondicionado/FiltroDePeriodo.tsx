import { Alert, IconButton, Stack, TextField } from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { SectionCard } from '../../components/ui/SectionCard';
import { diaVizinho } from './apoio';
import { Escolha } from './Escolha';
import { ATALHOS_DE_DIAS, atalhoDoPeriodo, ehUmDia, type Periodo, ultimosDias } from './filtroDePeriodo';

const OPCOES = ATALHOS_DE_DIAS.map((dias): [string, string] => [String(dias), dias === 1 ? 'Hoje' : `${dias} dias`]);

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
  const irParaODia = (data: string) => aoMudar({ de: data, ate: data });
  return (
    <SectionCard>
      <Stack spacing={1.5} role="group" aria-label="Período">
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          sx={{ alignItems: { sm: 'center' }, justifyContent: 'space-between', flexWrap: 'wrap', rowGap: 1.5 }}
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
              aoMudar={(dias) => aoMudar(ultimosDias(Number(dias), hoje))}
            />
            {ehUmDia(periodo) && (
              <>
                <IconButton aria-label="Dia anterior" onClick={() => irParaODia(diaVizinho(periodo.de, -1))}>
                  <ChevronLeftIcon />
                </IconButton>
                <IconButton
                  aria-label="Próximo dia"
                  disabled={periodo.ate >= hoje}
                  onClick={() => irParaODia(diaVizinho(periodo.de, 1))}
                >
                  <ChevronRightIcon />
                </IconButton>
              </>
            )}
          </Stack>
        </Stack>
        {erro && <Alert severity="warning">{erro}</Alert>}
      </Stack>
    </SectionCard>
  );
}
