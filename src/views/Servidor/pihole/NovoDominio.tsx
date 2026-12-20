import { useState, type FormEvent } from 'react';
import { Box, Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { useToast } from '../../../contexts/ToastContext';
import { piholeService } from '../../../services/pihole';
import type { FormaDominio, TipoDominio } from '../../../types/pihole';
import { acaoDoDominio, formaDoDominio, novoDominio, tipoDoDominio } from './dominiosDoPihole';
import { mensagemDoErro } from '../../../utils/erros';

export function NovoDominio({ onAdicionado }: Readonly<{ onAdicionado: () => void }>) {
  const { notify } = useToast();
  const [dominio, setDominio] = useState('');
  const [tipo, setTipo] = useState<TipoDominio>('BLOQUEADO');
  const [forma, setForma] = useState<FormaDominio>('EXATO');
  const [comentario, setComentario] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const salvar = (e: FormEvent) => {
    e.preventDefault();
    const novo = novoDominio(dominio, tipo, forma, comentario);
    if (!novo) return;
    setSalvando(true);
    setErro(null);
    piholeService
      .adicionarDominio(novo)
      .then((d) => {
        notify(`${d.dominio} ${acaoDoDominio(d.tipo)}`, 'success');
        setDominio('');
        setComentario('');
        onAdicionado();
      })
      .catch((e: unknown) => setErro(mensagemDoErro(e, 'Não foi possível adicionar o domínio')))
      .finally(() => setSalvando(false));
  };

  return (
    <Stack component="form" onSubmit={salvar} spacing={1} sx={{ px: 3, pt: 2 }}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: '2fr 1fr 1fr 1.5fr auto' },
          gap: 1.5,
          alignItems: 'center',
        }}
      >
        <TextField
          size="small"
          label={forma === 'REGEX' ? 'Expressão regular' : 'Domínio'}
          placeholder={forma === 'REGEX' ? '(^|\\.)tiktok\\.com$' : 'ads.exemplo.com'}
          value={dominio}
          onChange={(e) => setDominio(e.target.value)}
          required
        />
        <TextField
          select
          size="small"
          label="Ação"
          value={tipo}
          onChange={(e) => setTipo(tipoDoDominio(e.target.value))}
        >
          <MenuItem value="BLOQUEADO">Bloquear</MenuItem>
          <MenuItem value="PERMITIDO">Permitir</MenuItem>
        </TextField>
        <TextField
          select
          size="small"
          label="Forma"
          value={forma}
          onChange={(e) => setForma(formaDoDominio(e.target.value))}
        >
          <MenuItem value="EXATO">Exato</MenuItem>
          <MenuItem value="REGEX">Regex</MenuItem>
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
