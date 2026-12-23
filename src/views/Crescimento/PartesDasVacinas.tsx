import { Box, Button, IconButton, LinearProgress, Stack, Typography, type SxProps, type Theme } from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { cor } from './estilo';
import { dataCurta, hojeISO } from './formato';
import { acaoDaDose, legendaDaDose, mostraSituacao, proximaVacina, type Edicao } from './vacinas';
import type { Dose, GrupoVacinas, SituacaoVacina, VacinaExtra, Vacinas } from '../../types/crescimento';

type Abrir = (edicao: Edicao) => void;

const SITUACAO: Record<SituacaoVacina, { rotulo: string; cor: string; fundo: string }> = {
  APLICADA: { rotulo: 'aplicada', cor: cor.mentaForte, fundo: cor.mentaClaro },
  TOMAR_AGORA: { rotulo: 'tomar agora', cor: cor.azulForte, fundo: cor.azulClaro },
  ATRASADA: { rotulo: 'atrasada', cor: cor.amareloForte, fundo: cor.amareloClaro },
  PROXIMA: { rotulo: 'em breve', cor: cor.lilasForte, fundo: cor.lilasClaro },
  FUTURA: { rotulo: '', cor: cor.tintaSuave, fundo: 'transparent' },
  PRAZO_ENCERRADO: { rotulo: 'prazo encerrado', cor: cor.tintaSuave, fundo: cor.creme },
};

function SituacaoDose({ situacao, sx }: Readonly<{ situacao: SituacaoVacina; sx: SxProps<Theme> }>) {
  const { rotulo, cor: tinta, fundo } = SITUACAO[situacao];
  return (
    <Box
      sx={[
        {
          px: 1,
          borderRadius: 999,
          bgcolor: fundo,
          color: tinta,
          fontSize: '0.7rem',
          fontWeight: 700,
          whiteSpace: 'nowrap',
        },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    >
      {rotulo}
    </Box>
  );
}

function MarcaDaDose({ situacao }: Readonly<{ situacao: SituacaoVacina }>) {
  if (situacao === 'APLICADA') return <CheckCircleRoundedIcon sx={{ color: cor.mentaForte }} />;
  return (
    <Box
      sx={{
        width: 24,
        height: 24,
        borderRadius: '50%',
        border: `2px solid ${SITUACAO[situacao].cor}`,
        flexShrink: 0,
        opacity: 0.6,
      }}
    />
  );
}

function AcaoDaDose({ dose, podeEditar, abrir }: Readonly<{ dose: Dose; podeEditar: boolean; abrir: Abrir }>) {
  const acao = acaoDaDose(dose, podeEditar, hojeISO());
  const nome = `${dose.vacina}, ${dose.dose}`;
  if (acao === 'editar') {
    return (
      <IconButton size="small" aria-label={`Editar ${nome}`} onClick={() => abrir({ tipo: 'dose', dose })}>
        <EditOutlinedIcon fontSize="small" />
      </IconButton>
    );
  }
  if (acao === 'registrar') {
    return (
      <Button size="small" aria-label={`Registrar ${nome}`} onClick={() => abrir({ tipo: 'dose', dose })}>
        Registrar
      </Button>
    );
  }
  return null;
}

function LinhaDaDose({ dose, podeEditar, abrir }: Readonly<{ dose: Dose; podeEditar: boolean; abrir: Abrir }>) {
  const comSituacao = mostraSituacao(dose.situacao);
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', px: 2, py: 1, borderTop: `1px solid ${cor.borda}` }}>
      <MarcaDaDose situacao={dose.situacao} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body1" sx={{ fontWeight: 600 }}>
          {dose.vacina}
        </Typography>
        <Typography variant="caption" sx={{ color: cor.tintaSuave }}>
          {legendaDaDose(dose)}
        </Typography>
        {comSituacao && (
          <SituacaoDose situacao={dose.situacao} sx={{ display: { xs: 'table', sm: 'none' }, mt: 0.25 }} />
        )}
      </Box>
      {comSituacao && <SituacaoDose situacao={dose.situacao} sx={{ display: { xs: 'none', sm: 'block' } }} />}
      <AcaoDaDose dose={dose} podeEditar={podeEditar} abrir={abrir} />
    </Stack>
  );
}

export function ResumoDasVacinas({ vacinas }: Readonly<{ vacinas: Vacinas }>) {
  const proxima = proximaVacina(vacinas.grupos, hojeISO());
  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 2, flexWrap: 'wrap' }}>
      <Box sx={{ flex: 1, minWidth: 220 }}>
        <Typography sx={{ fontWeight: 700 }}>
          {vacinas.aplicadas} de {vacinas.total} doses do calendário
        </Typography>
        <LinearProgress
          variant="determinate"
          value={(vacinas.aplicadas / vacinas.total) * 100}
          sx={{
            height: 8,
            borderRadius: 4,
            mt: 0.5,
            bgcolor: cor.mentaClaro,
            '& .MuiLinearProgress-bar': { bgcolor: cor.mentaForte },
          }}
        />
        {proxima && (
          <Typography variant="body2" sx={{ color: cor.tintaSuave, mt: 0.75 }}>
            {proxima}
          </Typography>
        )}
      </Box>
      {vacinas.pendentes > 0 && (
        <Typography sx={{ color: cor.amareloForte, fontWeight: 600 }}>{vacinas.pendentes} para tomar</Typography>
      )}
    </Stack>
  );
}

export function GrupoDeDoses({
  grupo,
  podeEditar,
  abrir,
}: Readonly<{ grupo: GrupoVacinas; podeEditar: boolean; abrir: Abrir }>) {
  return (
    <Box sx={{ bgcolor: cor.papel, borderRadius: '22px', overflow: 'hidden' }}>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          px: 2,
          py: 1,
          bgcolor: grupo.aplicadas === grupo.total ? cor.mentaClaro : cor.creme,
        }}
      >
        <Typography sx={{ fontWeight: 700 }}>{grupo.rotulo}</Typography>
        <Typography variant="body2" color="text.secondary">
          {dataCurta(grupo.data)} · {grupo.aplicadas}/{grupo.total}
        </Typography>
      </Box>
      {grupo.doses.map((dose) => (
        <LinhaDaDose key={dose.id} dose={dose} podeEditar={podeEditar} abrir={abrir} />
      ))}
    </Box>
  );
}

export function OutrasVacinas({
  extras,
  podeEditar,
  abrir,
}: Readonly<{ extras: VacinaExtra[]; podeEditar: boolean; abrir: Abrir }>) {
  return (
    <Box sx={{ bgcolor: cor.papel, borderRadius: '22px', p: 2 }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography sx={{ fontWeight: 700 }}>Outras vacinas</Typography>
        {podeEditar && (
          <Button size="small" startIcon={<AddRoundedIcon />} onClick={() => abrir({ tipo: 'extra', extra: null })}>
            Adicionar
          </Button>
        )}
      </Stack>
      {extras.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          Particulares ou de campanha (meningo B...).
        </Typography>
      ) : (
        extras.map((vacina) => (
          <Stack key={vacina.id} direction="row" spacing={1} sx={{ alignItems: 'center', py: 0.75 }}>
            <CheckCircleRoundedIcon sx={{ color: cor.mentaForte }} />
            <Box sx={{ flex: 1 }}>
              <Typography sx={{ fontWeight: 600 }}>{vacina.nome}</Typography>
              <Typography variant="caption">
                {dataCurta(vacina.aplicadaEm)}
                {vacina.local && ` · ${vacina.local}`}
              </Typography>
            </Box>
            {podeEditar && (
              <IconButton
                size="small"
                aria-label={`Editar ${vacina.nome}`}
                onClick={() => abrir({ tipo: 'extra', extra: vacina })}
              >
                <EditOutlinedIcon fontSize="small" />
              </IconButton>
            )}
          </Stack>
        ))
      )}
    </Box>
  );
}
