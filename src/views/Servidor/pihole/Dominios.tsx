import { useState, type FormEvent } from 'react';
import { Box, Button, IconButton, MenuItem, Skeleton, Switch, TextField, Typography, Stack } from '@mui/material';
import { Dica } from '../../../components/ui/Dica';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import { SectionCard } from '../../../components/ui/SectionCard';
import { StatusPill } from '../../../components/ui/StatusPill';
import { EmptyState } from '../../../components/ui/EmptyState';
import { useExclusaoAdiada } from '../../../hooks/useExclusaoAdiada';
import { useToast } from '../../../contexts/ToastContext';
import { piholeService } from '../../../services/pihole';
import type { DominioPihole, FormaDominio, TipoDominio } from '../../../types/pihole';
import { dataHora } from '../formatos';
import { DataTable, type DataColumn } from '../../../components/ui/DataTable';
import { CartaoDaLinha, TextoCortado } from './CartaoDaLinha';
import { TABELA_PIHOLE } from './tabela';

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
    </Stack>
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
  const { ocultos, excluir } = useExclusaoAdiada({
    apagar: (id, config) => piholeService.removerDominio(Number(id), config),
    aoApagar: onMudou,
  });

  const ordenados = [...dominios]
    .filter((d) => !ocultos.has(String(d.id)))
    .sort((a, b) => a.tipo.localeCompare(b.tipo) || a.dominio.localeCompare(b.dominio, 'pt-BR'));

  const alternar = (d: DominioPihole) => {
    setAlterando(d.id);
    piholeService
      .alterarDominio(d.id, !d.ativo)
      .then(() => onMudou())
      .catch((e: Error) => notify(e.message, 'error'))
      .finally(() => setAlterando(null));
  };

  const remover = (d: DominioPihole) =>
    excluir(String(d.id), `${d.dominio} deixa de ser ${d.tipo === 'PERMITIDO' ? 'permitido' : 'bloqueado'}.`);

  const chave = (d: DominioPihole) => (
    <Switch
      size="small"
      checked={d.ativo}
      disabled={alterando === d.id}
      onChange={() => alternar(d)}
      slotProps={{ input: { 'aria-label': `${d.ativo ? 'Desativar' : 'Ativar'} ${d.dominio}` } }}
    />
  );
  const acao = (d: DominioPihole) => (
    <StatusPill size="sm" tone={d.tipo === 'PERMITIDO' ? 'success' : 'error'}>
      {d.tipo === 'PERMITIDO' ? 'permitido' : 'bloqueado'}
      {d.forma === 'REGEX' ? ' (regex)' : ''}
    </StatusPill>
  );
  const botaoRemover = (d: DominioPihole) => (
    <Dica title="Remover">
      <IconButton size="small" aria-label={`Remover ${d.dominio}`} onClick={() => remover(d)}>
        <DeleteOutlineIcon fontSize="small" />
      </IconButton>
    </Dica>
  );

  const colunas: DataColumn<DominioPihole>[] = [
    { id: 'ativo', header: 'Ativo', render: chave },
    {
      id: 'dominio',
      header: 'Domínio',
      cellSx: { maxWidth: 380 },
      render: (d) => (
        <>
          <TextoCortado texto={d.dominio} mono={d.forma === 'REGEX'} />
          {d.comentario && <Typography variant="caption">{d.comentario}</Typography>}
        </>
      ),
    },
    { id: 'acao', header: 'Ação', cellSx: { whiteSpace: 'nowrap' }, render: acao },
    {
      id: 'adicionado',
      header: 'Adicionado',
      cellSx: { whiteSpace: 'nowrap' },
      render: (d) => dataHora(d.adicionadoEm),
    },
    { id: 'remover', header: '', align: 'right', render: botaoRemover },
  ];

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
        <Box sx={{ mt: 1 }}>
          <DataTable
            ariaLabel="Domínios permitidos e bloqueados"
            {...TABELA_PIHOLE}
            columns={colunas}
            rows={ordenados}
            getRowKey={(d) => d.id}
            rowSx={(d) => (d.ativo ? undefined : { opacity: 0.6 })}
            renderMobileRow={(d) => (
              <CartaoDaLinha
                inicio={chave(d)}
                detalhes={
                  <>
                    {acao(d)}
                    {d.comentario && <span>{d.comentario}</span>}
                  </>
                }
                acao={botaoRemover(d)}
              >
                <TextoCortado texto={d.dominio} mono={d.forma === 'REGEX'} />
              </CartaoDaLinha>
            )}
          />
        </Box>
      )}
    </SectionCard>
  );
}
