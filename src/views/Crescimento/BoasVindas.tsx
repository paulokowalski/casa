import { useState } from 'react';
import { Box, Button, Stack, TextField, Typography } from '@mui/material';
import ChildCareRoundedIcon from '@mui/icons-material/ChildCareRounded';
import { crescimentoApi } from '../../services/crescimento';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { cor } from './estilo';
import type { Familia } from '../../types/crescimento';
import { mensagemDoErro } from '../../utils/erros';

export function BoasVindas({ onCriada }: Readonly<{ onCriada: (f: Familia) => void }>) {
  const [nome, setNome] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  return (
    <Box sx={{ maxWidth: 460, mx: 'auto', textAlign: 'center', py: 6 }}>
      <Box
        sx={{
          width: 88,
          height: 88,
          borderRadius: '50%',
          bgcolor: cor.rosaClaro,
          color: cor.rosaForte,
          mx: 'auto',
          mb: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ChildCareRoundedIcon sx={{ fontSize: 48 }} />
      </Box>
      <Typography variant="h2" sx={{ mb: 1 }}>
        Crescimento das crianças
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Fotos dos mêsversários, diário, curvas da OMS, marcos, vacinas e exames, num lugar só. Comece dando um nome à
        família.
      </Typography>
      <Stack direction="row" spacing={1}>
        <TextField
          fullWidth
          size="small"
          label="Nome da família"
          placeholder="Kowalski"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
        />
        <Button
          variant="contained"
          disabled={!nome.trim() || ocupado}
          onClick={async () => {
            setOcupado(true);
            try {
              onCriada(await crescimentoApi.criarFamilia(nome.trim()));
            } catch (e) {
              setErro(mensagemDoErro(e, 'Não foi possível criar a família.'));
            } finally {
              setOcupado(false);
            }
          }}
        >
          Criar
        </Button>
      </Stack>
      {erro && <AvisoErro mensagem={erro} />}
    </Box>
  );
}
