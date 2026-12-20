import { useState, type FormEvent } from 'react';
import { Box, Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { useToast } from '../../../contexts/ToastContext';
import { piholeService } from '../../../services/pihole';
import type { TipoLista } from '../../../types/pihole';
import { novaLista, tipoDaLista } from './listasDoPihole';
import { mensagemDoErro } from '../../../utils/erros';

export function NovaLista({ onAdicionada }: Readonly<{ onAdicionada: () => void }>) {
  const { notify } = useToast();
  const [endereco, setEndereco] = useState('');
  const [tipo, setTipo] = useState<TipoLista>('BLOQUEIO');
  const [comentario, setComentario] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const salvar = (e: FormEvent) => {
    e.preventDefault();
    const nova = novaLista(endereco, tipo, comentario);
    if (!nova) return;
    setSalvando(true);
    setErro(null);
    piholeService
      .adicionarLista(nova)
      .then(() => {
        notify('Lista adicionada. Ela passa a valer depois de "Atualizar listas".', 'success');
        setEndereco('');
        setComentario('');
        onAdicionada();
      })
      .catch((e: unknown) => setErro(mensagemDoErro(e)))
      .finally(() => setSalvando(false));
  };

  return (
    <Stack component="form" onSubmit={salvar} spacing={1} sx={{ px: 3, pt: 2 }}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: '3fr 1fr 1.5fr auto' },
          gap: 1.5,
          alignItems: 'center',
        }}
      >
        <TextField
          size="small"
          label="Endereço da lista"
          placeholder="https://..."
          type="url"
          value={endereco}
          onChange={(e) => setEndereco(e.target.value)}
          required
        />
        <TextField select size="small" label="Tipo" value={tipo} onChange={(e) => setTipo(tipoDaLista(e.target.value))}>
          <MenuItem value="BLOQUEIO">Bloqueia</MenuItem>
          <MenuItem value="PERMISSAO">Permite</MenuItem>
        </TextField>
        <TextField
          size="small"
          label="Comentário"
          value={comentario}
          onChange={(e) => setComentario(e.target.value)}
          slotProps={{ htmlInput: { maxLength: 200 } }}
        />
        <Button type="submit" variant="contained" startIcon={<AddIcon />} disabled={salvando}>
          Adicionar
        </Button>
      </Box>
      {erro && (
        <Typography variant="caption" color="error" role="alert">
          {erro}
        </Typography>
      )}
    </Stack>
  );
}
