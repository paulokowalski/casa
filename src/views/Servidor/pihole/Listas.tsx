import { useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  IconButton,
  Link,
  MenuItem,
  Skeleton,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import { SectionCard } from '../../../components/ui/SectionCard';
import { StatusPill } from '../../../components/ui/StatusPill';
import { EmptyState } from '../../../components/ui/EmptyState';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { useToast } from '../../../contexts/ToastContext';
import { piholeService } from '../../../services/pihole';
import type { ListaPihole, TipoLista } from '../../../types/pihole';
import { relativo } from '../formatos';
import { numeroBR, SITUACAO_LISTA } from './rotulos';
import { Paginacao } from './Paginacao';
import { usePaginaLocal } from './paginas';

function NovaLista({ onAdicionada }: Readonly<{ onAdicionada: () => void }>) {
  const { notify } = useToast();
  const [endereco, setEndereco] = useState('');
  const [tipo, setTipo] = useState<TipoLista>('BLOQUEIO');
  const [comentario, setComentario] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const salvar = (e: FormEvent) => {
    e.preventDefault();
    if (!endereco.trim()) return;
    setSalvando(true);
    setErro(null);
    piholeService
      .adicionarLista({ endereco: endereco.trim(), tipo, comentario: comentario.trim() || undefined })
      .then(() => {
        notify('Lista adicionada. Ela passa a valer depois de "Atualizar listas".', 'success');
        setEndereco('');
        setComentario('');
        onAdicionada();
      })
      .catch((e: Error) => setErro(e.message))
      .finally(() => setSalvando(false));
  };

  return (
    <Box component="form" onSubmit={salvar} sx={{ px: 3, pt: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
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
        <TextField select size="small" label="Tipo" value={tipo} onChange={(e) => setTipo(e.target.value as TipoLista)}>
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
    </Box>
  );
}

interface ListasProps {
  listas: ListaPihole[];
  carregando: boolean;
  onMudou: () => void;
}

export function Listas({ listas, carregando, onMudou }: Readonly<ListasProps>) {
  const { notify } = useToast();
  const [alterando, setAlterando] = useState<number | null>(null);
  const [remover, setRemover] = useState<ListaPihole | null>(null);
  const [removendo, setRemovendo] = useState(false);
  const [erroRemover, setErroRemover] = useState<string | null>(null);

  const alternar = (l: ListaPihole) => {
    setAlterando(l.id);
    piholeService
      .alterarLista(l.id, !l.ativa)
      .then(() => {
        notify('Lista alterada. A mudança vale depois de "Atualizar listas".', 'success');
        onMudou();
      })
      .catch((e: Error) => notify(e.message, 'error'))
      .finally(() => setAlterando(null));
  };

  const confirmarRemocao = () => {
    if (!remover) return;
    setRemovendo(true);
    setErroRemover(null);
    piholeService
      .removerLista(remover.id)
      .then(() => {
        notify('Lista removida. Atualize as listas para os domínios dela saírem.', 'success');
        setRemover(null);
        onMudou();
      })
      .catch((e: Error) => setErroRemover(e.message))
      .finally(() => setRemovendo(false));
  };

  const paginaAtual = usePaginaLocal(listas);
  const totalAtivas = listas.filter((l) => l.ativa && l.tipo === 'BLOQUEIO').reduce((s, l) => s + l.dominios, 0);

  return (
    <SectionCard
      title="Listas de bloqueio"
      subtitle={`Baixadas da internet pelo Pi-hole · ${numeroBR(totalAtivas)} domínios nas listas ativas`}
      padding="flush"
    >
      <NovaLista onAdicionada={onMudou} />
      {carregando && listas.length === 0 ? (
        <Box sx={{ p: 3 }}>
          <Skeleton variant="rounded" height={160} />
        </Box>
      ) : listas.length === 0 ? (
        <Box sx={{ p: 3 }}>
          <EmptyState message="Nenhuma lista cadastrada." compact />
        </Box>
      ) : (
        <Box sx={{ overflowX: 'auto', mt: 1 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ pl: 3 }}>Ativa</TableCell>
                <TableCell>Lista</TableCell>
                <TableCell align="right">Domínios</TableCell>
                <TableCell>Situação</TableCell>
                <TableCell>Baixada</TableCell>
                <TableCell sx={{ pr: 2 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {paginaAtual.visiveis.map((l) => {
                const s = SITUACAO_LISTA[l.situacao];
                return (
                  <TableRow key={l.id} hover sx={{ opacity: l.ativa ? 1 : 0.6 }}>
                    <TableCell sx={{ pl: 2 }}>
                      <Switch
                        size="small"
                        checked={l.ativa}
                        disabled={alterando === l.id}
                        onChange={() => alternar(l)}
                        slotProps={{ input: { 'aria-label': `${l.ativa ? 'Desativar' : 'Ativar'} ${l.endereco}` } }}
                      />
                    </TableCell>
                    <TableCell sx={{ maxWidth: 420 }}>
                      <Link
                        href={l.endereco}
                        target="_blank"
                        rel="noopener noreferrer"
                        underline="hover"
                        title={l.endereco}
                        sx={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                      >
                        {l.endereco}
                      </Link>
                      <Typography variant="caption">
                        {l.tipo === 'PERMISSAO' ? 'Permite · ' : ''}
                        {l.comentario ?? ''}
                      </Typography>
                    </TableCell>
                    <TableCell align="right" sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                      {numeroBR(l.dominios)}
                      {l.dominiosInvalidos > 0 && (
                        <Typography variant="caption" component="div">
                          {numeroBR(l.dominiosInvalidos)} inválidos
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusPill size="sm" tone={s.tom}>
                        {s.rotulo}
                      </StatusPill>
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{relativo(l.baixadaEm)}</TableCell>
                    <TableCell align="right" sx={{ pr: 2 }}>
                      <Tooltip title="Remover">
                        <IconButton size="small" aria-label={`Remover ${l.endereco}`} onClick={() => setRemover(l)}>
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Box>
      )}
      <Paginacao total={paginaAtual.total} pagina={paginaAtual.pagina} onPagina={paginaAtual.setPagina} />
      <ConfirmDialog
        open={remover !== null}
        title="Remover a lista?"
        description={remover ? `${remover.endereco} sai do Pi-hole. Os domínios dela saem na próxima atualização.` : ''}
        confirmLabel="Remover"
        destructive
        loading={removendo}
        error={erroRemover}
        onConfirm={confirmarRemocao}
        onClose={() => {
          setRemover(null);
          setErroRemover(null);
        }}
      />
    </SectionCard>
  );
}
