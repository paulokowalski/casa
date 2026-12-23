import { Box, Button, Stack, Typography } from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import { cor } from '../estilo';
import { quando } from '../formato';
import { textoDaConsulta, type AcaoDaConsulta } from './consultas';
import type { ConsultaMarcada } from '../../../types/crescimento';

function LinhaDaConsulta({
  consulta,
  podeEditar,
  agir,
}: Readonly<{ consulta: ConsultaMarcada; podeEditar: boolean; agir: (acao: AcaoDaConsulta) => void }>) {
  const texto = textoDaConsulta(consulta);
  return (
    <Box sx={{ py: 1.25, borderTop: `1px solid ${cor.borda}` }}>
      <Typography sx={{ fontWeight: 600 }}>{texto}</Typography>
      <Typography variant="body2" sx={{ color: cor.tintaSuave }}>
        {quando(consulta.dias)}
        {consulta.retorno && ' · retorno'}
      </Typography>
      {podeEditar && (
        <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 1, mt: 0.5, ml: -1 }}>
          <Button aria-label={`Registrar ${texto}`} onClick={() => agir({ tipo: 'registrar', consulta })}>
            Registrar
          </Button>
          <Button aria-label={`Remarcar ${texto}`} onClick={() => agir({ tipo: 'remarcar', consulta })}>
            Remarcar
          </Button>
          <Button color="error" aria-label={`Desmarcar ${texto}`} onClick={() => agir({ tipo: 'desmarcar', consulta })}>
            Desmarcar
          </Button>
        </Stack>
      )}
    </Box>
  );
}

export function ConsultasMarcadas({
  proximas,
  podeEditar,
  agir,
}: Readonly<{ proximas: ConsultaMarcada[]; podeEditar: boolean; agir: (acao: AcaoDaConsulta) => void }>) {
  return (
    <Box
      component="section"
      aria-labelledby="t-marcadas"
      sx={{ bgcolor: cor.papel, borderRadius: '22px', p: 2, pb: 1 }}
    >
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1, gap: 1 }}>
        <Typography id="t-marcadas" component="h2" sx={{ fontWeight: 700 }}>
          Consultas marcadas
        </Typography>
        {podeEditar && (
          <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={() => agir({ tipo: 'marcar' })}>
            Marcar consulta
          </Button>
        )}
      </Stack>
      {proximas.length === 0 && (
        <Typography variant="body2" color="text.secondary" sx={{ pb: 1 }}>
          Nenhuma consulta marcada. O retorno anotado no diário aparece aqui sozinho.
        </Typography>
      )}
      {proximas.map((c) => (
        <LinhaDaConsulta key={c.id} consulta={c} podeEditar={podeEditar} agir={agir} />
      ))}
    </Box>
  );
}
