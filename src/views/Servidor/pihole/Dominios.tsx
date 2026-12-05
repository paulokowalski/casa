import { useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  IconButton,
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
import type { DominioPihole, FormaDominio, TipoDominio } from '../../../types/pihole';
import { dataHora } from '../formatos';
import { Paginacao } from './Paginacao';
import { usePaginaLocal } from './paginas';

function NovoDominio({ onAdicionado }: Readonly<{ onAdicionado: () => void }>) {
  const { notify } = useToast();
  const [dominio, setDominio] = useState('');
  const [tipo, setTipo] = useState<TipoDominio>('BLOQUEADO');
  const [forma, setForma] = useState<FormaDominio>('EXATO');
  const [comentario, setComentario] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const salvar = (e: FormEvent) => {
    e.preventDefault();
    if (!dominio.trim()) return;
    setSalvando(true);
    setErro(null);
    piholeService
      .adicionarDominio({ dominio: dominio.trim(), tipo, forma, comentario: comentario.trim() || undefined })
      .then((d) => {
        notify(`${d.dominio} ${d.tipo === 'PERMITIDO' ? 'permitido' : 'bloqueado'}`, 'success');
        setDominio('');
        setComentario('');
        onAdicionado();
      })
      .catch((e: Error) => setErro(e.message))
      .finally(() => setSalvando(false));
  };

  return (
    <Box component="form" onSubmit={salvar} sx={{ px: 3, pt: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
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
          onChange={(e) => setTipo(e.target.value as TipoDominio)}
        >
          <MenuItem value="BLOQUEADO">Bloquear</MenuItem>
          <MenuItem value="PERMITIDO">Permitir</MenuItem>
        </TextField>
        <TextField
          select
          size="small"
          label="Forma"
          value={forma}
          onChange={(e) => setForma(e.target.value as FormaDominio)}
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
    </Box>
  );
}

interface DominiosProps {
  dominios: DominioPihole[];
  carregando: boolean;
  onMudou: () => void;
}

export function Dominios({ dominios, carregando, onMudou }: Readonly<DominiosProps>) {
  const { notify } = useToast();
  const [alterando, setAlterando] = useState<number | null>(null);
  const [remover, setRemover] = useState<DominioPihole | null>(null);
  const [removendo, setRemovendo] = useState(false);
  const [erroRemover, setErroRemover] = useState<string | null>(null);

  const ordenados = [...dominios].sort(
    (a, b) => a.tipo.localeCompare(b.tipo) || a.dominio.localeCompare(b.dominio, 'pt-BR'),
  );
  const paginaAtual = usePaginaLocal(ordenados);

  const alternar = (d: DominioPihole) => {
    setAlterando(d.id);
    piholeService
      .alterarDominio(d.id, !d.ativo)
      .then(() => onMudou())
      .catch((e: Error) => notify(e.message, 'error'))
      .finally(() => setAlterando(null));
  };

  const confirmarRemocao = () => {
    if (!remover) return;
    setRemovendo(true);
    setErroRemover(null);
    piholeService
      .removerDominio(remover.id)
      .then(() => {
        notify(`${remover.dominio} removido`, 'success');
        setRemover(null);
        onMudou();
      })
      .catch((e: Error) => setErroRemover(e.message))
      .finally(() => setRemovendo(false));
  };

  return (
    <SectionCard
      title="Domínios permitidos e bloqueados"
      subtitle="Valem na hora, por cima das listas: permitir libera um site que a lista bloqueia"
      padding="flush"
    >
      <NovoDominio onAdicionado={onMudou} />
      {carregando && dominios.length === 0 ? (
        <Box sx={{ p: 3 }}>
          <Skeleton variant="rounded" height={160} />
        </Box>
      ) : ordenados.length === 0 ? (
        <Box sx={{ p: 3 }}>
          <EmptyState message="Nenhum domínio cadastrado à mão." compact />
        </Box>
      ) : (
        <Box sx={{ overflowX: 'auto', mt: 1 }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ pl: 3 }}>Ativo</TableCell>
                <TableCell>Domínio</TableCell>
                <TableCell>Ação</TableCell>
                <TableCell>Adicionado</TableCell>
                <TableCell sx={{ pr: 2 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {paginaAtual.visiveis.map((d) => (
                <TableRow key={d.id} hover sx={{ opacity: d.ativo ? 1 : 0.6 }}>
                  <TableCell sx={{ pl: 2 }}>
                    <Switch
                      size="small"
                      checked={d.ativo}
                      disabled={alterando === d.id}
                      onChange={() => alternar(d)}
                      slotProps={{ input: { 'aria-label': `${d.ativo ? 'Desativar' : 'Ativar'} ${d.dominio}` } }}
                    />
                  </TableCell>
                  <TableCell sx={{ maxWidth: 380 }}>
                    <Box
                      sx={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        fontFamily: d.forma === 'REGEX' ? 'monospace' : undefined,
                      }}
                      title={d.dominio}
                    >
                      {d.dominio}
                    </Box>
                    {d.comentario && <Typography variant="caption">{d.comentario}</Typography>}
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    <StatusPill size="sm" tone={d.tipo === 'PERMITIDO' ? 'success' : 'error'}>
                      {d.tipo === 'PERMITIDO' ? 'permitido' : 'bloqueado'}
                      {d.forma === 'REGEX' ? ' (regex)' : ''}
                    </StatusPill>
                  </TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>{dataHora(d.adicionadoEm)}</TableCell>
                  <TableCell align="right" sx={{ pr: 2 }}>
                    <Tooltip title="Remover">
                      <IconButton size="small" aria-label={`Remover ${d.dominio}`} onClick={() => setRemover(d)}>
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      )}
      <Paginacao total={paginaAtual.total} pagina={paginaAtual.pagina} onPagina={paginaAtual.setPagina} />
      <ConfirmDialog
        open={remover !== null}
        title="Remover o domínio?"
        description={
          remover ? `${remover.dominio} deixa de ser ${remover.tipo === 'PERMITIDO' ? 'permitido' : 'bloqueado'}.` : ''
        }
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
