import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  FormControlLabel,
  IconButton,
  MenuItem,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  Stack,
} from '@mui/material';
import { Dica } from '../../components/ui/Dica';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import { Modal } from '../../components/ui/Modal';
import { passagensService } from '../../services/passagens';
import type { RotaPassagem } from '../../types/passagens';

import { AcoesDoDialogo } from '../../components/ui/AcoesDoDialogo';
import { VAZIO, completo, doRota, errosDoForm, paraInput, type Form, type LinhaData, type Modo } from './formRota';
import { Grade } from '../../components/ui/Grade';

const DIAS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'];

interface FormRotaProps {
  open: boolean;
  /** Rota a editar; sem ela, cria uma nova. */
  rota: RotaPassagem | null;
  onClose: () => void;
  onSalvo: () => void;
}

export function FormRota({ open, rota, onClose, onSalvo }: Readonly<FormRotaProps>) {
  const [f, setF] = useState<Form>(VAZIO);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setF(rota ? doRota(rota) : VAZIO);
      setErro(null);
    }
  }, [open, rota]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((atual) => ({ ...atual, [k]: v }));
  const setData = (i: number, campo: keyof LinhaData, v: string) =>
    setF((atual) => ({ ...atual, datas: atual.datas.map((d, j) => (j === i ? { ...d, [campo]: v } : d)) }));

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
      .catch((e: Error) => setErro(e.message))
      .finally(() => setSalvando(false));
  };

  const grade = { display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } } as const;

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
        <Box sx={grade}>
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
        </Box>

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
          <Stack spacing={1.5}>
            {f.datas.map((d, i) => (
              <Stack key={i} direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                <TextField
                  label="Ida"
                  type="date"
                  value={d.ida}
                  onChange={(e) => setData(i, 'ida', e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                  sx={{ flex: 1 }}
                />
                {!f.somenteIda && (
                  <TextField
                    label="Volta"
                    type="date"
                    value={d.volta}
                    onChange={(e) => setData(i, 'volta', e.target.value)}
                    slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: d.ida || undefined } }}
                    sx={{ flex: 1 }}
                  />
                )}
                <Dica title="Tirar estas datas">
                  <span>
                    <IconButton
                      aria-label="Tirar estas datas"
                      disabled={f.datas.length === 1}
                      onClick={() =>
                        set(
                          'datas',
                          f.datas.filter((_, j) => j !== i),
                        )
                      }
                    >
                      <DeleteOutlineIcon />
                    </IconButton>
                  </span>
                </Dica>
              </Stack>
            ))}
            <Box>
              <Button
                size="small"
                startIcon={<AddIcon />}
                onClick={() => set('datas', [...f.datas, { ida: '', volta: '' }])}
                disabled={f.datas.length >= 20}
              >
                Outras datas
              </Button>
            </Box>
          </Stack>
        ) : (
          <Stack spacing={2}>
            <Box sx={grade}>
              <TextField
                label="Ida a partir de"
                type="date"
                value={f.inicio}
                onChange={(e) => set('inicio', e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <TextField
                label="Ida até"
                type="date"
                value={f.fim}
                onChange={(e) => set('fim', e.target.value)}
                error={!!erros.fim}
                helperText={erros.fim}
                slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: f.inicio || undefined } }}
              />
            </Box>
            <Grade colunas={{ xs: 1, sm: 3 }} sx={{ gap: 2 }}>
              <TextField
                label="Testar ida a cada"
                value={f.passoDias}
                onChange={(e) => set('passoDias', e.target.value)}
                slotProps={{ htmlInput: { inputMode: 'numeric' } }}
                error={!!erros.passoDias}
                helperText={erros.passoDias ?? 'dias (1 = todo dia)'}
              />
              {!f.somenteIda && (
                <>
                  <TextField
                    label="Viagem de (dias)"
                    value={f.duracaoMin}
                    onChange={(e) => set('duracaoMin', e.target.value)}
                    error={!!erros.duracaoMin}
                    helperText={erros.duracaoMin}
                    slotProps={{ htmlInput: { inputMode: 'numeric' } }}
                  />
                  <TextField
                    label="até (dias)"
                    value={f.duracaoMax}
                    onChange={(e) => set('duracaoMax', e.target.value)}
                    error={!!erros.duracaoMax}
                    helperText={erros.duracaoMax}
                    slotProps={{ htmlInput: { inputMode: 'numeric' } }}
                  />
                </>
              )}
            </Grade>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Só nestes dias da semana (nenhum = todos)
              </Typography>
              <ToggleButtonGroup
                size="small"
                value={f.diasSemana}
                onChange={(_, v: number[]) => set('diasSemana', [...v].sort())}
                aria-label="Dias da semana"
                sx={{ display: 'flex', flexWrap: 'wrap', mt: 0.5 }}
              >
                {DIAS.map((d, i) => (
                  <ToggleButton key={d} value={i}>
                    {d}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
            </Box>
            <Typography variant="caption" color="text.secondary">
              O robô faz até 30 buscas por rota a cada rodada e sorteia as combinações quando há mais que isso.
            </Typography>
          </Stack>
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

        <Box>
          <Typography variant="caption" color="text.secondary">
            Passageiros (até 9; o preço buscado é o total de todos)
          </Typography>
          <Grade colunas={{ xs: 2, sm: 4 }} sx={{ gap: 2, mt: 1 }}>
            {(
              [
                ['adultos', 'Adultos', '12 anos ou mais', 1],
                ['criancas', 'Crianças', '2 a 11 anos', 0],
                ['bebesColo', 'Bebês no colo', 'até 2 anos', 0],
                ['bebesAssento', 'Bebês c/ assento', 'até 2 anos', 0],
              ] as const
            ).map(([campo, rotulo, ajuda, minimo]) => (
              <TextField
                key={campo}
                select
                label={rotulo}
                value={f[campo]}
                onChange={(e) => set(campo, e.target.value)}
                helperText={ajuda}
              >
                {Array.from({ length: 10 - minimo }, (_, i) => String(i + minimo)).map((n) => (
                  <MenuItem key={n} value={n}>
                    {n}
                  </MenuItem>
                ))}
              </TextField>
            ))}
          </Grade>
        </Box>

        <FormControlLabel
          control={<Switch checked={f.ativa} onChange={(e) => set('ativa', e.target.checked)} />}
          label={f.ativa ? 'Monitorando' : 'Pausada (o robô não busca)'}
        />

        {erro && <Alert severity="error">{erro}</Alert>}
      </Stack>
    </Modal>
  );
}
