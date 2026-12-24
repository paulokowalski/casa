import { useState } from 'react';
import {
  Alert,
  Checkbox,
  FormControlLabel,
  MenuItem,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Stack,
  Typography,
} from '@mui/material';
import { Modal } from '../../components/ui/Modal';
import { passagensService } from '../../services/passagens';
import type { RotaPassagem } from '../../types/passagens';

import { AcoesDoDialogo } from '../../components/ui/AcoesDoDialogo';
import { VAZIO, completo, doRota, errosDoForm, paraInput, type Form, type Modo, type RitmoDoRobo } from './formRota';
import { Grade } from '../../components/ui/Grade';
import { DatasFixas, Passageiros, PeriodoFlexivel, type MudarCampoDaRota } from './PartesDaRota';
import { mensagemDoErro } from '../../utils/erros';

interface FormRotaProps {
  open: boolean;
  /** Rota a editar; sem ela, cria uma nova. */
  rota: RotaPassagem | null;
  robo: RitmoDoRobo | null;
  onClose: () => void;
  onSalvo: () => void;
}

export function FormRota({ open, rota, robo, onClose, onSalvo }: Readonly<FormRotaProps>) {
  const [f, setF] = useState<Form>(() => (rota ? doRota(rota) : VAZIO));
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const set: MudarCampoDaRota = (campo, valor) => setF((atual) => ({ ...atual, [campo]: valor }));

  const erros = errosDoForm(f);
  const invalido = Object.keys(erros).length > 0 || !completo(f);

  const salvar = () => {
    if (invalido) return;
    setSalvando(true);
    setErro(null);
    const dados = paraInput(f);
    const pedido = rota ? passagensService.atualizarRota(rota.id, dados) : passagensService.criarRota(dados);
    pedido
      .then(() => {
        onSalvo();
        onClose();
      })
      .catch((e: unknown) => setErro(mensagemDoErro(e)))
      .finally(() => setSalvando(false));
  };

  return (
    <Modal
      open={open}
      onClose={salvando ? () => undefined : onClose}
      title={rota ? 'Editar rota' : 'Nova rota'}
      maxWidth="md"
      actions={
        <AcoesDoDialogo onCancelar={onClose} onClick={salvar} disabled={invalido} ocupado={salvando}>
          {rota ? 'Salvar' : 'Criar rota'}
        </AcoesDoDialogo>
      }
    >
      <Stack spacing={2.5}>
        <TextField
          label="Nome"
          value={f.nome}
          onChange={(e) => set('nome', e.target.value)}
          placeholder="Ex.: Fortaleza - São Paulo (set/2027)"
          required
          fullWidth
          autoFocus={!rota}
        />
        <Grade colunas={{ xs: 1, sm: 2 }} sx={{ gap: 2 }}>
          <TextField
            label="Origem"
            value={f.origem}
            onChange={(e) => set('origem', e.target.value)}
            placeholder="FOR"
            helperText="Código de 3 letras; vários separados por vírgula"
            required
          />
          <TextField
            label="Destino"
            value={f.destino}
            onChange={(e) => set('destino', e.target.value)}
            placeholder="GRU, CGH"
            helperText="Ex.: GRU, CGH, VCP para São Paulo"
            required
          />
        </Grade>

        <Stack direction="row" spacing={2} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
          <ToggleButtonGroup
            size="small"
            exclusive
            value={f.modo}
            onChange={(_, v: Modo | null) => v && set('modo', v)}
            aria-label="Tipo de datas"
          >
            <ToggleButton value="datas">Datas fixas</ToggleButton>
            <ToggleButton value="janela">Período flexível</ToggleButton>
          </ToggleButtonGroup>
          <FormControlLabel
            control={<Checkbox checked={f.somenteIda} onChange={(e) => set('somenteIda', e.target.checked)} />}
            label="Só ida"
          />
        </Stack>

        {f.modo === 'datas' ? (
          <DatasFixas form={f} mudar={set} />
        ) : (
          <PeriodoFlexivel form={f} mudar={set} erros={erros} robo={robo} />
        )}

        <Grade colunas={{ xs: 2, sm: 4 }} sx={{ gap: 2 }}>
          <TextField
            label="Preço-alvo (R$)"
            value={f.precoAlvo}
            onChange={(e) => set('precoAlvo', e.target.value)}
            slotProps={{ htmlInput: { inputMode: 'decimal' } }}
            error={!!erros.precoAlvo}
            helperText={erros.precoAlvo ?? `total, ${f.somenteIda ? 'só ida' : 'ida e volta'}`}
          />
          <TextField select label="Escalas" value={f.maxEscalas} onChange={(e) => set('maxEscalas', e.target.value)}>
            <MenuItem value="0">Só direto</MenuItem>
            <MenuItem value="1">Até 1</MenuItem>
            <MenuItem value="2">Até 2</MenuItem>
            <MenuItem value="qualquer">Qualquer</MenuItem>
          </TextField>
          <TextField
            label="Queda p/ alerta (%)"
            value={f.quedaPct}
            onChange={(e) => set('quedaPct', e.target.value)}
            slotProps={{ htmlInput: { inputMode: 'numeric' } }}
            error={!!erros.quedaPct}
            helperText={erros.quedaPct ?? 'abaixo da média'}
          />
        </Grade>

        <Passageiros form={f} mudar={set} />
        {rota && (
          <Typography variant="caption" color="text.secondary">
            Mudar os passageiros ou as escalas recomeça os preços desta rota aqui na tela.
          </Typography>
        )}

        <FormControlLabel
          control={<Switch checked={f.ativa} onChange={(e) => set('ativa', e.target.checked)} />}
          label={f.ativa ? 'Monitorando' : 'Pausada (o robô não busca)'}
        />

        {erro && <Alert severity="error">{erro}</Alert>}
      </Stack>
    </Modal>
  );
}
