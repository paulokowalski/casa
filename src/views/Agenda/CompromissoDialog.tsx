import { mensagemDoErro } from '../../utils/erros';
import { chavesDe, ehChaveDe } from '../../utils/chaves';
import { useState, type ChangeEvent } from 'react';
import { FormControlLabel, MenuItem, Stack, Switch, TextField } from '@mui/material';
import { Modal } from '../../components/ui/Modal';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { agendaService } from '../../services/agenda';
import type { AlertaAgenda, CompromissoInput, RepeticaoAgenda } from '../../types/agenda';
import { ROTULO_ALERTA, diasEntre } from './calendario';

import { AcoesDoDialogo } from '../../components/ui/AcoesDoDialogo';

export type Edicao = { id: string | null; dados: CompromissoInput };

const PRECISA_HORA: AlertaAgenda[] = ['NA_HORA', 'UMA_HORA_ANTES'];

const REPETICOES: { valor: RepeticaoAgenda; rotulo: string }[] = [
  { valor: 'NAO', rotulo: 'Não repete' },
  { valor: 'SEMANAL', rotulo: 'Toda semana' },
  { valor: 'MENSAL', rotulo: 'Todo mês' },
  { valor: 'ANUAL', rotulo: 'Todo ano (aniversário, renovação...)' },
];

export function CompromissoDialog({
  edicao,
  onFechar,
  onSalvo,
}: Readonly<{ edicao: Edicao | null; onFechar: () => void; onSalvo: (data: string) => void }>) {
  return (
    <Modal open={edicao !== null} onClose={onFechar} title={edicao?.id ? 'Editar compromisso' : 'Marcar compromisso'}>
      {edicao && (
        <Formulario key={edicao.id ?? edicao.dados.data} edicao={edicao} onFechar={onFechar} onSalvo={onSalvo} />
      )}
    </Modal>
  );
}

function Formulario({
  edicao,
  onFechar,
  onSalvo,
}: Readonly<{ edicao: Edicao; onFechar: () => void; onSalvo: (data: string) => void }>) {
  const [d, setD] = useState<CompromissoInput>(edicao.dados);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [variosDias, setVariosDias] = useState(edicao.dados.dataFim !== null);
  const faltaHora = !variosDias && !d.hora && PRECISA_HORA.includes(d.alerta);
  const alertaSemHora = variosDias && PRECISA_HORA.includes(d.alerta);
  const fimInvalido = variosDias && (!d.dataFim || !d.data || d.dataFim <= d.data);
  const repete = !variosDias && d.repeticao !== 'NAO';
  const ateInvalido = repete && !!d.repetirAte && !!d.data && d.repetirAte < d.data;
  const totalDeDias = variosDias && d.data && d.dataFim && !fimInvalido ? diasEntre(d.data, d.dataFim) + 1 : null;
  const pode =
    !!d.data && d.titulo.trim().length > 0 && !faltaHora && !alertaSemHora && !fimInvalido && !ateInvalido && !ocupado;
  const campo = (k: keyof CompromissoInput) => (e: ChangeEvent<HTMLInputElement>) =>
    setD((x) => ({ ...x, [k]: e.target.value === '' && k !== 'titulo' ? null : e.target.value }));

  async function salvar() {
    setOcupado(true);
    setErro(null);
    try {
      const dados = variosDias
        ? { ...d, hora: null, repeticao: 'NAO' as const, repetirAte: null }
        : { ...d, dataFim: null, repetirAte: d.repeticao === 'NAO' ? null : d.repetirAte };
      const salvo = edicao.id ? await agendaService.atualizar(edicao.id, dados) : await agendaService.criar(dados);
      onSalvo(salvo.data);
    } catch (e) {
      setErro(mensagemDoErro(e));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <Stack spacing={2} sx={{ pt: 0.5 }}>
      <TextField
        label="O que é"
        placeholder="Dentista, reunião, renovar documento..."
        value={d.titulo}
        onChange={campo('titulo')}
        required
        autoFocus
        slotProps={{ htmlInput: { maxLength: 100 } }}
      />
      <FormControlLabel
        control={<Switch checked={variosDias} onChange={(e) => setVariosDias(e.target.checked)} />}
        label="Vários dias (férias, viagem...)"
      />
      <Stack direction="row" spacing={2}>
        <TextField
          label={variosDias ? 'Primeiro dia' : 'Data'}
          type="date"
          value={d.data}
          onChange={campo('data')}
          required
          fullWidth
          slotProps={{ inputLabel: { shrink: true } }}
        />
        {variosDias ? (
          <TextField
            label="Último dia"
            type="date"
            value={d.dataFim ?? ''}
            onChange={campo('dataFim')}
            required
            fullWidth
            error={Boolean(d.dataFim) && fimInvalido}
            helperText={totalDeDias ? `${totalDeDias} dias` : d.dataFim && fimInvalido ? 'Depois do primeiro dia' : ' '}
            slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: d.data || undefined } }}
          />
        ) : (
          <TextField
            label="Hora"
            type="time"
            value={d.hora ?? ''}
            onChange={campo('hora')}
            fullWidth
            error={faltaHora}
            helperText={faltaHora ? 'Informe a hora para esse alerta' : 'Opcional'}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        )}
      </Stack>
      {!variosDias && (
        <Stack direction="row" spacing={2}>
          <TextField
            select
            label="Repetir"
            value={d.repeticao}
            onChange={(e) => {
              const repeticao = REPETICOES.find((r) => r.valor === e.target.value)?.valor;
              if (repeticao) setD((x) => ({ ...x, repeticao }));
            }}
            fullWidth
            helperText={edicao.id && repete ? 'Mudar aqui vale para todas as datas' : undefined}
          >
            {REPETICOES.map((r) => (
              <MenuItem key={r.valor} value={r.valor}>
                {r.rotulo}
              </MenuItem>
            ))}
          </TextField>
          {repete && (
            <TextField
              label="Até (opcional)"
              type="date"
              value={d.repetirAte ?? ''}
              onChange={campo('repetirAte')}
              fullWidth
              error={ateInvalido}
              helperText={ateInvalido ? 'Depois da primeira data' : 'Vazio = sem fim'}
              slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: d.data || undefined } }}
            />
          )}
        </Stack>
      )}
      <TextField
        select
        label="Alerta no Telegram"
        value={d.alerta}
        onChange={(e) => {
          const alerta = e.target.value;
          if (ehChaveDe(ROTULO_ALERTA, alerta)) setD((x) => ({ ...x, alerta }));
        }}
        error={alertaSemHora}
        helperText={
          alertaSemHora
            ? 'Vários dias não tem hora: escolha no dia ou na véspera'
            : variosDias
              ? 'Avisa no primeiro dia'
              : undefined
        }
      >
        {chavesDe(ROTULO_ALERTA)
          .filter((a) => !variosDias || !PRECISA_HORA.includes(a) || a === d.alerta)
          .map((a) => (
            <MenuItem key={a} value={a}>
              {ROTULO_ALERTA[a]}
            </MenuItem>
          ))}
      </TextField>
      <TextField
        label="Local"
        value={d.local ?? ''}
        onChange={campo('local')}
        slotProps={{ htmlInput: { maxLength: 120 } }}
      />
      <TextField
        label="Observação"
        value={d.observacao ?? ''}
        onChange={campo('observacao')}
        multiline
        minRows={2}
        helperText="Não vai no alerta do Telegram"
        slotProps={{ htmlInput: { maxLength: 1000 } }}
      />
      {erro && <AvisoErro mensagem={erro} />}
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
        <AcoesDoDialogo onCancelar={onFechar} onClick={salvar} disabled={!pode} ocupado={ocupado}>
          {edicao.id ? 'Salvar' : 'Marcar'}
        </AcoesDoDialogo>
      </Stack>
    </Stack>
  );
}
