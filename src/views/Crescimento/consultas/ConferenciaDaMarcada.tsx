import { Alert, Box, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { diaMes } from '../../../lib/avisos/comum';
import type { RespostaDaMarcada } from '../registroDialog';
import type { ConsultaMarcada } from '../../../types/crescimento';

function PerguntaDaMarcada({
  marcada,
  resposta,
  responder,
}: Readonly<{
  marcada: ConsultaMarcada;
  resposta: RespostaDaMarcada | null;
  responder: (resposta: RespostaDaMarcada) => void;
}>) {
  const pergunta = `É a consulta marcada para ${diaMes(marcada.data)}?`;
  const respondida = resposta?.id === marcada.id ? resposta.ehEla : null;
  return (
    <Box>
      <Typography sx={{ fontWeight: 600, mb: 0.75 }}>{pergunta}</Typography>
      <ToggleButtonGroup
        exclusive
        fullWidth
        size="small"
        value={respondida}
        onChange={(_e, ehEla: boolean | null) => ehEla !== null && responder({ id: marcada.id, ehEla })}
        aria-label={pergunta}
      >
        <ToggleButton value={true}>Sim</ToggleButton>
        <ToggleButton value={false}>Não</ToggleButton>
      </ToggleButtonGroup>
    </Box>
  );
}

export function ConferenciaDaMarcada({
  marcada,
  naoConferiu,
  resposta,
  responder,
}: Readonly<{
  marcada: ConsultaMarcada | null;
  naoConferiu: boolean;
  resposta: RespostaDaMarcada | null;
  responder: (resposta: RespostaDaMarcada) => void;
}>) {
  if (naoConferiu)
    return (
      <Alert severity="warning">
        Não deu para conferir as consultas marcadas. Se esta era uma delas, a tela pergunta de novo depois da data.
      </Alert>
    );
  return marcada && <PerguntaDaMarcada marcada={marcada} resposta={resposta} responder={responder} />;
}
