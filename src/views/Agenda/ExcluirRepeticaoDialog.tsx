import { Button, Stack, Typography } from '@mui/material';
import { Modal } from '../../components/ui/Modal';
import type { ItemAgenda } from '../../types/agenda';
import { dataLonga } from './calendario';
import type { Exclusao } from './telaDaAgenda';

interface ExcluirRepeticaoDialogProps {
  item: ItemAgenda | null;
  onFechar: () => void;
  aoEscolher: (item: ItemAgenda, exclusao: Exclusao) => void;
}

export function ExcluirRepeticaoDialog({ item, onFechar, aoEscolher }: Readonly<ExcluirRepeticaoDialogProps>) {
  return (
    <Modal
      open={item !== null}
      onClose={onFechar}
      maxWidth="xs"
      title="O que excluir?"
      actions={
        <Button variant="outlined" onClick={onFechar}>
          Cancelar
        </Button>
      }
    >
      {item && (
        <Stack spacing={1.5}>
          <Typography variant="body1" sx={{ overflowWrap: 'anywhere' }}>
            &quot;{item.titulo}&quot; se repete.
          </Typography>
          <Button variant="outlined" color="error" onClick={() => aoEscolher(item, 'SO_ESTA_DATA')}>
            Só esta data ({dataLonga(item.data)})
          </Button>
          <Button variant="outlined" color="error" onClick={() => aoEscolher(item, 'TUDO')}>
            Todas as datas
          </Button>
        </Stack>
      )}
    </Modal>
  );
}
