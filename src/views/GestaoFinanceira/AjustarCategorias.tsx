import { useState } from 'react';
import { Box, Button, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { EmptyState } from '../../components/ui/EmptyState';
import { Modal } from '../../components/ui/Modal';
import { useGestaoFinanceira } from '../../contexts/GestaoFinanceiraContext';
import { useToast } from '../../contexts/ToastContext';
import { palette } from '../../styles/tokens';
import type { CategoriaDoOrcamento, GrupoDeOrcamento } from '../../types/categorias';
import { mensagemDoErro } from '../../utils/erros';

const NENHUM = 'NENHUM';
type Escolha = GrupoDeOrcamento | typeof NENHUM;

const ESCOLHAS: { valor: Escolha; rotulo: string }[] = [
  { valor: 'ESSENCIAL', rotulo: 'Essencial' },
  { valor: 'ESTILO_DE_VIDA', rotulo: 'Estilo de vida' },
  { valor: NENHUM, rotulo: 'Sem classificação' },
];

interface LinhaDaCategoriaProps {
  categoria: CategoriaDoOrcamento;
  salvando: boolean;
  aoEscolher: (categoria: CategoriaDoOrcamento, grupo: GrupoDeOrcamento | null) => void;
}

function LinhaDaCategoria({ categoria, salvando, aoEscolher }: Readonly<LinhaDaCategoriaProps>) {
  return (
    <Box component="li" sx={{ py: 1.5, borderTop: `1px solid ${palette.gray[100]}` }}>
      <Typography sx={{ fontWeight: 600, mb: 1 }}>{categoria.nome}</Typography>
      <ToggleButtonGroup
        exclusive
        fullWidth
        value={categoria.grupo ?? NENHUM}
        disabled={salvando}
        onChange={(_e, nova: Escolha | null) => nova && aoEscolher(categoria, nova === NENHUM ? null : nova)}
        aria-label={`Classificação de ${categoria.nome}`}
      >
        {ESCOLHAS.map((e) => (
          <ToggleButton key={e.valor} value={e.valor} sx={{ minHeight: 44, px: 0.5, lineHeight: 1.2 }}>
            {e.rotulo}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
    </Box>
  );
}

export function AjustarCategorias({ open, onClose }: Readonly<{ open: boolean; onClose: () => void }>) {
  const { categoriasDoOrcamento, classificarCategoria } = useGestaoFinanceira();
  const { notify } = useToast();
  const [salvando, setSalvando] = useState<string[]>([]);

  const escolher = async (categoria: CategoriaDoOrcamento, grupo: GrupoDeOrcamento | null) => {
    setSalvando((ids) => [...ids, categoria.id]);
    try {
      await classificarCategoria(categoria, grupo);
    } catch (e) {
      notify(mensagemDoErro(e), 'error');
    } finally {
      setSalvando((ids) => ids.filter((id) => id !== categoria.id));
    }
  };

  const categorias = categoriasDoOrcamento ?? [];
  return (
    <Modal open={open} onClose={onClose} title="Ajustar categorias" actions={<Button onClick={onClose}>Fechar</Button>}>
      <Stack spacing={2}>
        <Typography variant="body2" color="text.secondary">
          Cada escolha é salva na hora e vale para todas as pessoas da casa, nas contas e no cartão.
        </Typography>
        {categorias.length === 0 ? (
          <EmptyState message="Nenhuma categoria cadastrada." />
        ) : (
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {categorias.map((c) => (
              <LinhaDaCategoria
                key={c.id}
                categoria={c}
                salvando={salvando.includes(c.id)}
                aoEscolher={(categoria, grupo) => void escolher(categoria, grupo)}
              />
            ))}
          </Box>
        )}
      </Stack>
    </Modal>
  );
}
