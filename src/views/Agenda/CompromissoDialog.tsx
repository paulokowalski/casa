import { mensagemDoErro } from '../../utils/erros';
import { chavesDe, ehChaveDe } from '../../utils/chaves';
import { useState, type ChangeEvent } from 'react';
import { Alert, FormControlLabel, MenuItem, Stack, Switch, TextField } from '@mui/material';
import { Modal } from '../../components/ui/Modal';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { agendaService } from '../../services/agenda';
import type { AlertaAgenda, CompromissoInput, ItemAgenda, RepeticaoAgenda } from '../../types/agenda';
import { ROTULO_ALERTA, diasEntre } from './calendario';
import { CampoDeDataOuHora } from './CampoDeDataOuHora';
import { avisoDeConflito } from './conflitos';
import { useConflitos } from './useConflitos';
import { AcoesDoDialogo } from '../../components/ui/AcoesDoDialogo';

export type Edicao = { id: string | null; dados: CompromissoInput };

type CampoDeDigitar = 'data' | 'dataFim' | 'hora' | 'repetirAte';

const OBRIGATORIOS: (keyof CompromissoInput)[] = ['titulo', 'data'];

const PRECISA_HORA: AlertaAgenda[] = ['NA_HORA', 'UMA_HORA_ANTES'];

const REPETICOES: { valor: RepeticaoAgenda; rotulo: string }[] = [
  { valor: 'NAO', rotulo: 'Não repete' },
  { valor: 'SEMANAL', rotulo: 'Toda semana' },
  { valor: 'MENSAL', rotulo: 'Todo mês' },
  { valor: 'ANUAL', rotulo: 'Todo ano (aniversário, renovação...)' },
];

interface FormularioProps {
  edicao: Edicao;
  ocultos: ReadonlySet<string>;
  onFechar: () => void;
  onSalvo: (salvo: ItemAgenda) => void;
}

type CompromissoDialogProps = Omit<FormularioProps, 'edicao'> & { edicao: Edicao | null };

export function CompromissoDialog({ edicao, ...resto }: Readonly<CompromissoDialogProps>) {
  return (
    <Modal
      open={edicao !== null}
      onClose={resto.onFechar}
      title={edicao?.id ? 'Editar compromisso' : 'Marcar compromisso'}
    >
      {edicao && <Formulario key={edicao.id ?? edicao.dados.data} edicao={edicao} {...resto} />}
    </Modal>
  );
}

function Formulario({ edicao, ocultos, onFechar, onSalvo }: Readonly<FormularioProps>) {
  const [d, setD] = useState<CompromissoInput>(edicao.dados);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [variosDias, setVariosDias] = useState(edicao.dados.dataFim !== null);
  const [incompletos, setIncompletos] = useState<ReadonlySet<CampoDeDigitar>>(new Set());
  const faltaHora = !variosDias && !d.hora && PRECISA_HORA.includes(d.alerta);
  const alertaSemHora = variosDias && PRECISA_HORA.includes(d.alerta);
  const fimInvalido = variosDias && (!d.dataFim || !d.data || d.dataFim <= d.data);
  const repete = !variosDias && d.repeticao !== 'NAO';
  const ateInvalido = repete && !!d.repetirAte && !!d.data && d.repetirAte < d.data;
  const totalDeDias = variosDias && d.data && d.dataFim && !fimInvalido ? diasEntre(d.data, d.dataFim) + 1 : null;
  const conflitos = useConflitos({ id: edicao.id, data: d.data, hora: variosDias ? null : d.hora }, ocultos);
  const conflito = avisoDeConflito(conflitos, repete);
  const pode =
    incompletos.size === 0 &&
    !!d.data &&
    d.titulo.trim().length > 0 &&
    !faltaHora &&
    !alertaSemHora &&
    !fimInvalido &&
    !ateInvalido &&
    !ocupado;
  const mudar = (k: keyof CompromissoInput, valor: string) =>
    setD((x) => ({ ...x, [k]: valor === '' && !OBRIGATORIOS.includes(k) ? null : valor }));
  const campo = (k: keyof CompromissoInput) => (e: ChangeEvent<HTMLInputElement>) => mudar(k, e.target.value);
  const conferir = (k: CampoDeDigitar, incompleto: boolean) =>
    setIncompletos((atuais) => new Set([...atuais].filter((c) => c !== k).concat(incompleto ? k : [])));
  const deDigitar = (k: CampoDeDigitar) => ({
    value: d[k] ?? '',
    incompleto: incompletos.has(k),
    aoMudar: (valor: string) => mudar(k, valor),
    aoConferir: (incompleto: boolean) => conferir(k, incompleto),
  });
  const trocarVariosDias = (varios: boolean) => {
    setVariosDias(varios);
    conferir(varios ? 'hora' : 'dataFim', false);
    if (varios) conferir('repetirAte', false);
  };

  async function salvar() {
    setOcupado(true);
    setErro(null);
    try {
      const dados = variosDias
        ? { ...d, hora: null, repeticao: 'NAO' as const, repetirAte: null }
        : { ...d, dataFim: null, repetirAte: d.repeticao === 'NAO' ? null : d.repetirAte };
      const salvo = edicao.id ? await agendaService.atualizar(edicao.id, dados) : await agendaService.criar(dados);
      onSalvo(salvo);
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
        control={<Switch checked={variosDias} onChange={(e) => trocarVariosDias(e.target.checked)} />}
        label="Vários dias (férias, viagem...)"
      />
      <Stack direction="row" spacing={2}>
        <CampoDeDataOuHora
          {...deDigitar('data')}
          label={variosDias ? 'Primeiro dia' : 'Data'}
          type="date"
          avisoDeIncompleto="Complete a data"
          required
        />
        {variosDias ? (
          <CampoDeDataOuHora
            {...deDigitar('dataFim')}
            label="Último dia"
            type="date"
            min={d.data || undefined}
            avisoDeIncompleto="Complete a data"
            required
            error={Boolean(d.dataFim) && fimInvalido}
            helperText={totalDeDias ? `${totalDeDias} dias` : d.dataFim && fimInvalido ? 'Depois do primeiro dia' : ' '}
          />
        ) : (
          <CampoDeDataOuHora
            {...deDigitar('hora')}
            label="Hora"
            type="time"
            avisoDeIncompleto="Complete a hora ou apague"
            error={faltaHora}
            helperText={faltaHora ? 'Informe a hora para esse alerta' : 'Opcional'}
          />
        )}
      </Stack>
      {conflito && (
        <Alert severity="warning" role="status">
          {conflito}
        </Alert>
      )}
      {!variosDias && (
        <Stack direction="row" spacing={2}>
          <TextField
            select
            label="Repetir"
            value={d.repeticao}
            onChange={(e) => {
              const repeticao = REPETICOES.find((r) => r.valor === e.target.value)?.valor;
              if (repeticao) setD((x) => ({ ...x, repeticao }));
              if (repeticao === 'NAO') conferir('repetirAte', false);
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
            <CampoDeDataOuHora
              {...deDigitar('repetirAte')}
              label="Até (opcional)"
              type="date"
              min={d.data || undefined}
              avisoDeIncompleto="Complete a data ou apague"
              error={ateInvalido}
              helperText={ateInvalido ? 'Depois da primeira data' : 'Vazio = sem fim'}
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
