import { useState, type FormEvent } from 'react';
import { Box, Button, MenuItem, Stack, TextField } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import type { FiltroConsultasPihole } from '../../../types/pihole';
import { FILTRO_SITUACOES, FILTRO_TIPOS, rotuloSituacao } from './rotulos';
import { camposDoFiltro, filtroDosCampos, type CamposDoFiltro } from './registro';

const TODOS = '';

export function FiltrosDoRegistro({
  inicial,
  onBuscar,
}: Readonly<{ inicial: FiltroConsultasPihole; onBuscar: (f: FiltroConsultasPihole) => void }>) {
  const [campos, setCampos] = useState(() => camposDoFiltro(inicial));
  const mudar = (campo: keyof CamposDoFiltro) => (e: { target: { value: string } }) =>
    setCampos((atuais) => ({ ...atuais, [campo]: e.target.value }));

  const buscar = (e: FormEvent) => {
    e.preventDefault();
    onBuscar(filtroDosCampos(campos));
  };
  const limpar = () => {
    setCampos(camposDoFiltro({}));
    onBuscar({});
  };

  return (
    <Box
      component="form"
      onSubmit={buscar}
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: '2fr 1.2fr 1.4fr 1fr auto' },
        gap: 1.5,
        alignItems: 'center',
        px: 3,
        pt: 2,
      }}
    >
      <TextField
        size="small"
        label="Domínio"
        placeholder="*.google.com"
        value={campos.dominio}
        onChange={mudar('dominio')}
      />
      <TextField
        size="small"
        label="Aparelho (IP)"
        placeholder="192.168.1.*"
        value={campos.cliente}
        onChange={mudar('cliente')}
      />
      <TextField select size="small" label="Situação" value={campos.situacao} onChange={mudar('situacao')}>
        <MenuItem value={TODOS}>Todas</MenuItem>
        {FILTRO_SITUACOES.map((s) => (
          <MenuItem key={s} value={s}>
            {rotuloSituacao(s)}
          </MenuItem>
        ))}
      </TextField>
      <TextField select size="small" label="Tipo" value={campos.tipo} onChange={mudar('tipo')}>
        <MenuItem value={TODOS}>Todos</MenuItem>
        {FILTRO_TIPOS.map((t) => (
          <MenuItem key={t} value={t}>
            {t}
          </MenuItem>
        ))}
      </TextField>
      <Stack direction="row" spacing={1}>
        <Button type="submit" variant="contained" startIcon={<SearchIcon />}>
          Buscar
        </Button>
        <Button onClick={limpar}>Limpar</Button>
      </Stack>
    </Box>
  );
}
