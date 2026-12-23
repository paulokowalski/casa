import { Box, Button, Stack, Typography } from '@mui/material';
import { cor } from '../estilo';
import { perguntaDaPassada, textoDaConsulta, type AcaoDaConsulta } from './consultas';
import type { ConsultaMarcada } from '../../../types/crescimento';

export function ConsultasQuePassaram({
  passadas,
  podeEditar,
  agir,
}: Readonly<{ passadas: ConsultaMarcada[]; podeEditar: boolean; agir: (acao: AcaoDaConsulta) => void }>) {
  return passadas.map((consulta) => (
    <Box
      key={consulta.id}
      component="section"
      aria-label={podeEditar ? perguntaDaPassada(consulta) : 'Consulta sem registro'}
      sx={{ bgcolor: cor.amareloClaro, borderRadius: '22px', p: 2 }}
    >
      <Typography sx={{ fontWeight: 700 }}>
        {podeEditar ? perguntaDaPassada(consulta) : 'Consulta sem registro no diário'}
      </Typography>
      <Typography variant="body2" sx={{ color: cor.tintaSuave }}>
        {textoDaConsulta(consulta)}
      </Typography>
      {podeEditar && (
        <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 1, mt: 1.25 }}>
          <Button variant="contained" onClick={() => agir({ tipo: 'registrar', consulta })}>
            Registrar
          </Button>
          <Button variant="outlined" onClick={() => agir({ tipo: 'remarcar', consulta })}>
            Remarcar
          </Button>
          <Button onClick={() => agir({ tipo: 'naoAconteceu', consulta })}>Não aconteceu</Button>
        </Stack>
      )}
    </Box>
  ));
}
