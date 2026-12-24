import { Link as RouterLink } from 'react-router-dom';
import { Box, Button, Checkbox, FormControlLabel, Link, Stack, Typography } from '@mui/material';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { Modal } from '../../components/ui/Modal';
import { StatusPill } from '../../components/ui/StatusPill';
import { podeMarcar } from '../../lib/itemDaAgenda';
import type { ItemAgenda } from '../../types/agenda';
import { COR_TIPO, ehExterno, linhasDoDetalhe, situacao } from './calendario';

interface DetalhesItemProps {
  item: ItemAgenda | null;
  hoje: string;
  ocupado: boolean;
  onFechar: () => void;
  aoMarcar: (i: ItemAgenda, feito: boolean) => void;
  aoEditar: (i: ItemAgenda) => void;
  aoExcluir: (i: ItemAgenda) => void;
}

export function DetalhesItem({
  item: i,
  hoje,
  ocupado,
  onFechar,
  aoMarcar,
  aoEditar,
  aoExcluir,
}: Readonly<DetalhesItemProps>) {
  const proprio = i?.compromissoId != null;
  return (
    <Modal
      open={i !== null}
      onClose={onFechar}
      maxWidth="xs"
      title={
        i && (
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minWidth: 0 }}>
            <Box sx={{ flexShrink: 0, width: 14, height: 14, borderRadius: 1, bgcolor: COR_TIPO[i.tipo] }} />
            <Box component="span" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
              {i.titulo}
            </Box>
          </Stack>
        )
      }
      actions={
        i &&
        proprio && (
          <>
            <Button startIcon={<EditOutlinedIcon />} aria-label={`Editar ${i.titulo}`} onClick={() => aoEditar(i)}>
              Editar
            </Button>
            <Button
              color="error"
              startIcon={<DeleteOutlineRoundedIcon />}
              aria-label={`Excluir ${i.titulo}`}
              onClick={() => aoExcluir(i)}
            >
              Excluir
            </Button>
          </>
        )
      }
    >
      {i && (
        <Stack spacing={1}>
          <Box>
            <StatusPill tone={i.concluido ? 'success' : 'brand'}>{situacao(i, hoje)}</StatusPill>
          </Box>
          {linhasDoDetalhe(i).map((l) => (
            <Typography key={l} variant="body2" color="text.secondary">
              {l}
            </Typography>
          ))}
          {podeMarcar(i) && (
            <FormControlLabel
              control={
                <Checkbox checked={i.concluido} disabled={ocupado} onChange={(e) => aoMarcar(i, e.target.checked)} />
              }
              label="Feito"
            />
          )}
          {!proprio &&
            (ehExterno(i.link) ? (
              <Link href={i.link} target="_blank" rel="noopener noreferrer" variant="body2">
                Abrir no Google
              </Link>
            ) : (
              <Link component={RouterLink} to={i.link} variant="body2">
                Abrir
              </Link>
            ))}
        </Stack>
      )}
    </Modal>
  );
}
