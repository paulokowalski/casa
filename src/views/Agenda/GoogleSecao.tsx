import { useCallback, useEffect, useState } from 'react';
import { Alert, Box, Button, CircularProgress, Stack, TextField, Typography } from '@mui/material';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { Carregando } from '../../components/ui/Carregando';
import { useToast } from '../../contexts/ToastContext';
import { agendaService } from '../../services/agenda';
import type { EstadoGoogle } from '../../types/agenda';

const ENDERECO_DO_GOOGLE = /^https:\/\/accounts\.google\.com\//;

function quandoSincronizou(instante: string | null): string {
  if (!instante) return 'ainda não sincronizou (leva alguns minutos depois de conectar)';
  return `última sincronização: ${new Date(instante).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}`;
}

export function GoogleSecao({ onMudou }: Readonly<{ onMudou: () => void }>) {
  const [estado, setEstado] = useState<EstadoGoogle | null>(null);
  const [conectando, setConectando] = useState(false);
  const [endereco, setEndereco] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const { notify } = useToast();

  const carregar = useCallback(() => {
    agendaService
      .google()
      .then(setEstado)
      .catch((e: Error) => setErro(e.message));
  }, []);

  useEffect(carregar, [carregar]);

  async function executar(acao: () => Promise<void>) {
    setOcupado(true);
    setErro(null);
    try {
      await acao();
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setOcupado(false);
    }
  }

  const abrirGoogle = () =>
    executar(async () => {
      const { url } = await agendaService.conectarGoogle();
      if (!ENDERECO_DO_GOOGLE.test(url)) throw new Error('O servidor devolveu um endereço inesperado.');
      window.open(url, '_blank', 'noopener');
      setEndereco('');
      setConectando(true);
    });

  const concluir = () =>
    executar(async () => {
      setEstado(await agendaService.concluirGoogle(endereco.trim()));
      setConectando(false);
      notify('Google conectado. Os eventos aparecem em alguns minutos.', 'success');
      onMudou();
    });

  const sincronizar = () =>
    executar(async () => {
      await agendaService.sincronizarGoogle();
      notify('Sincronizando com o Google. Leva alguns instantes.', 'info');
    });

  const desconectar = () =>
    executar(async () => {
      await agendaService.desconectarGoogle();
      notify('Google desconectado.', 'success');
      carregar();
      onMudou();
    });

  if (!estado && !erro) return <Carregando linhas={2} />;

  return (
    <Stack spacing={1.5}>
      <Typography variant="subtitle2">Google Agenda</Typography>
      {estado && !estado.disponivel && (
        <Alert severity="info">O Google Agenda ainda não foi configurado no servidor.</Alert>
      )}
      {estado?.disponivel && !estado.conectado && !conectando && (
        <Typography variant="body2" sx={{ color: 'text.secondary' }}>
          Traz para cá os eventos e os feriados do seu Google Agenda e manda os itens da casa para uma agenda “Casa” no
          seu Google.
        </Typography>
      )}
      {estado?.conectado && (
        <Box>
          <Typography variant="body2">Conectado{estado.email ? ` como ${estado.email}` : ''}.</Typography>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>
            {quandoSincronizou(estado.sincronizadoEm)}
          </Typography>
        </Box>
      )}
      {estado?.erro && <Alert severity="warning">{estado.erro}</Alert>}
      {conectando && (
        <>
          <Box component="ol" sx={{ m: 0, pl: 2.5, color: 'text.secondary', typography: 'body2' }}>
            <li>Na aba do Google que abriu, escolha a conta e autorize.</li>
            <li>
              No fim, o navegador mostra uma página de erro (“não é possível acessar 127.0.0.1”). É normal: copie o
              endereço dela inteiro.
            </li>
            <li>Cole aqui e clique em “Concluir”.</li>
          </Box>
          <TextField
            label="Endereço da página 127.0.0.1"
            value={endereco}
            onChange={(e) => setEndereco(e.target.value)}
            placeholder="http://127.0.0.1/?state=...&code=..."
            slotProps={{ htmlInput: { maxLength: 2000 } }}
          />
        </>
      )}
      {erro && <AvisoErro mensagem={erro} />}
      {estado?.disponivel && (
        <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end', flexWrap: 'wrap' }} useFlexGap>
          {estado.conectado && !conectando && (
            <>
              <Button color="error" onClick={desconectar} disabled={ocupado}>
                Desconectar
              </Button>
              <Button onClick={sincronizar} disabled={ocupado}>
                Sincronizar agora
              </Button>
            </>
          )}
          {conectando ? (
            <>
              <Button onClick={() => setConectando(false)} disabled={ocupado}>
                Cancelar
              </Button>
              <Button
                variant="contained"
                onClick={concluir}
                disabled={ocupado || endereco.trim() === ''}
                startIcon={ocupado ? <CircularProgress size={16} color="inherit" /> : undefined}
              >
                Concluir
              </Button>
            </>
          ) : (
            <Button
              variant={estado.conectado ? 'text' : 'contained'}
              onClick={abrirGoogle}
              disabled={ocupado}
              startIcon={<OpenInNewRoundedIcon />}
            >
              {estado.conectado ? 'Conectar de novo' : 'Conectar Google'}
            </Button>
          )}
        </Stack>
      )}
    </Stack>
  );
}
