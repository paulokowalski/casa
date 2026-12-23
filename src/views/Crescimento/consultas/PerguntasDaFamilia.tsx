import { useCallback, useState, type FormEvent } from 'react';
import { Checkbox, FormControlLabel, IconButton, Stack, TextField, Typography } from '@mui/material';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import { AvisoErro } from '../../../components/ui/AvisoErro';
import { BotaoComEspera } from '../../../components/ui/BotaoComEspera';
import { Carregando } from '../../../components/ui/Carregando';
import { useToast } from '../../../contexts/ToastContext';
import { crescimentoApi } from '../../../services/crescimento';
import { mensagemDoErro } from '../../../utils/erros';
import { cor } from '../estilo';
import { useCarregar } from '../useCarregar';
import type { PerguntaDaConsulta } from '../../../types/crescimento';

const LIMITE_DA_PERGUNTA = 300;

function LinhaDaPergunta({
  pergunta,
  podeEditar,
  ocupado,
  marcar,
  apagar,
}: Readonly<{
  pergunta: PerguntaDaConsulta;
  podeEditar: boolean;
  ocupado: boolean;
  marcar: () => void;
  apagar: () => void;
}>) {
  return (
    <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
      <FormControlLabel
        control={<Checkbox checked={pergunta.feita} onChange={marcar} disabled={!podeEditar || ocupado} />}
        label={pergunta.texto}
        sx={{
          minWidth: 0,
          overflowWrap: 'anywhere',
          textDecoration: pergunta.feita ? 'line-through' : 'none',
          '& .MuiFormControlLabel-label': { color: pergunta.feita ? cor.tintaSuave : cor.tinta },
        }}
      />
      {podeEditar && (
        <IconButton aria-label={`Apagar pergunta: ${pergunta.texto}`} onClick={apagar} disabled={ocupado}>
          <DeleteOutlineRoundedIcon fontSize="small" />
        </IconButton>
      )}
    </Stack>
  );
}

export function PerguntasDaFamilia({ criancaId, podeEditar }: Readonly<{ criancaId: string; podeEditar: boolean }>) {
  const { notify } = useToast();
  const { dados, erro, recarregar } = useCarregar(useCallback(() => crescimentoApi.perguntas(criancaId), [criancaId]));
  const [nova, setNova] = useState('');
  const [ocupado, setOcupado] = useState(false);

  async function executar(acao: () => Promise<unknown>) {
    setOcupado(true);
    try {
      await acao();
      recarregar();
      return true;
    } catch (e) {
      notify(mensagemDoErro(e), 'error');
      return false;
    } finally {
      setOcupado(false);
    }
  }

  async function adicionar(evento: FormEvent) {
    evento.preventDefault();
    const texto = nova.trim();
    if (texto && (await executar(() => crescimentoApi.criarPergunta(criancaId, texto)))) setNova('');
  }

  if (erro && !dados) return <AvisoErro mensagem={erro} tentar={recarregar} />;
  if (!dados) return <Carregando />;
  return (
    <Stack spacing={0.5}>
      {dados.length === 0 && (
        <Typography variant="body2" color="text.secondary">
          Anote aqui o que não quer esquecer de perguntar.
        </Typography>
      )}
      {dados.map((p) => (
        <LinhaDaPergunta
          key={p.id}
          pergunta={p}
          podeEditar={podeEditar}
          ocupado={ocupado}
          marcar={() => executar(() => crescimentoApi.alterarPergunta(criancaId, { ...p, feita: !p.feita }))}
          apagar={() => executar(() => crescimentoApi.excluirPergunta(criancaId, p.id))}
        />
      ))}
      {podeEditar && (
        <Stack component="form" onSubmit={adicionar} direction="row" spacing={1} sx={{ pt: 1, alignItems: 'center' }}>
          <TextField
            label="Nova pergunta"
            value={nova}
            onChange={(e) => setNova(e.target.value)}
            size="small"
            fullWidth
            slotProps={{ htmlInput: { maxLength: LIMITE_DA_PERGUNTA } }}
          />
          <BotaoComEspera type="submit" variant="outlined" disabled={!nova.trim()} ocupado={ocupado}>
            Adicionar
          </BotaoComEspera>
        </Stack>
      )}
    </Stack>
  );
}
