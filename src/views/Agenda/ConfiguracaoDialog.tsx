import { useEffect, useState } from 'react';
import { Alert, Box, Button, CircularProgress, Divider, Stack, TextField, Typography } from '@mui/material';
import { Modal } from '../../components/ui/Modal';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { Carregando } from '../../components/ui/Carregando';
import { useToast } from '../../contexts/ToastContext';
import { agendaService } from '../../services/agenda';
import type { ConfiguracaoAgenda } from '../../types/agenda';
import { GoogleSecao } from './GoogleSecao';

export function ConfiguracaoDialog({
  aberto,
  onFechar,
  onSalva,
}: Readonly<{ aberto: boolean; onFechar: () => void; onSalva: () => void }>) {
  return (
    <Modal open={aberto} onClose={onFechar} title="Configurar a agenda">
      {aberto && <Formulario onFechar={onFechar} onSalva={onSalva} />}
    </Modal>
  );
}

function Formulario({ onFechar, onSalva }: Readonly<{ onFechar: () => void; onSalva: () => void }>) {
  const [config, setConfig] = useState<ConfiguracaoAgenda | null>(null);
  const [chat, setChat] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const { notify } = useToast();

  useEffect(() => {
    agendaService
      .configuracao()
      .then((c) => {
        setConfig(c);
        setChat(c.telegramChatId ?? '');
      })
      .catch((e: Error) => setErro(e.message));
  }, []);

  const chatValido = chat.trim() === '' || /^-?\d{1,20}$/.test(chat.trim());
  const salvo = config && (config.telegramChatId ?? '') === chat.trim();

  async function salvar() {
    setOcupado(true);
    setErro(null);
    try {
      const c = await agendaService.salvarConfiguracao({ telegramChatId: chat.trim() || null });
      setConfig(c);
      notify('Configuração salva.', 'success');
      onSalva();
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  async function testar() {
    setOcupado(true);
    setErro(null);
    try {
      await agendaService.testarTelegram();
      notify('Mensagem de teste enviada. Confira o Telegram.', 'success');
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  if (!config && !erro) return <Carregando linhas={3} />;

  return (
    <Stack spacing={2} sx={{ pt: 0.5 }}>
      <GoogleSecao onMudou={onSalva} />
      <Divider />
      <Typography variant="subtitle2">Alertas no Telegram</Typography>
      {config && !config.telegramDisponivel && (
        <Alert severity="info">
          O bot do Telegram ainda não foi ligado no servidor. Você pode deixar seu chat salvo; os alertas começam quando
          ele for ligado.
        </Alert>
      )}
      <Box component="ol" sx={{ m: 0, pl: 2.5, color: 'text.secondary', typography: 'body2' }}>
        <li>No Telegram, abra o bot da casa e mande /start.</li>
        <li>
          Descubra o id do seu chat: mande qualquer mensagem para o @userinfobot, que responde com o seu id (um número).
        </li>
        <li>Cole o número aqui, salve e use “Testar”.</li>
      </Box>
      <TextField
        label="Id do chat no Telegram"
        value={chat}
        onChange={(e) => setChat(e.target.value)}
        error={!chatValido}
        helperText={chatValido ? 'Vazio desliga os alertas' : 'O id é só número (ex.: 123456789)'}
        slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: 21 } }}
      />
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        A fatura de cada cartão entra na agenda no dia de vencimento do cadastro do cartão (Administração → Cartões).
      </Typography>
      {erro && <AvisoErro mensagem={erro} />}
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end', flexWrap: 'wrap' }} useFlexGap>
        <Button onClick={testar} disabled={ocupado || !config?.telegramDisponivel || !salvo || !config?.telegramChatId}>
          Testar
        </Button>
        <Button onClick={onFechar} disabled={ocupado}>
          Fechar
        </Button>
        <Button
          variant="contained"
          onClick={salvar}
          disabled={ocupado || !chatValido}
          startIcon={ocupado ? <CircularProgress size={16} color="inherit" /> : undefined}
        >
          Salvar
        </Button>
      </Stack>
    </Stack>
  );
}
