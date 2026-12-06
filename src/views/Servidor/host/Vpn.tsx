import { Box, Typography } from '@mui/material';
import { SectionCard } from '../../../components/ui/SectionCard';
import type { Tone } from '../../../styles/tokens';
import type { AparelhoTailscale, ServidorHost } from '../../../types/servidor';
import { bytes, relativo } from '../formatos';
import { coluna } from './apoio';
import { Item } from './Pecas';

/** Handshake WireGuard com o servidor mais novo que isso = aparelho trocando tráfego com ele agora. */
const ACESSO_RECENTE_MS = 3 * 60 * 1000;

function acessandoAgora(a: AparelhoTailscale): boolean {
  if (!a.ultimoHandshake) return false;
  return Date.now() - new Date(a.ultimoHandshake).getTime() < ACESSO_RECENTE_MS;
}

/** Acessando agora primeiro, depois online, depois offline (o visto mais recentemente antes). */
function ordemAparelho(a: AparelhoTailscale): number {
  if (acessandoAgora(a)) return 0;
  return a.online ? 1 : 2;
}

function AparelhosVpn({ aparelhos, eu }: Readonly<{ aparelhos: AparelhoTailscale[]; eu?: string | null }>) {
  if (aparelhos.length === 0) return null;
  const lista = [...aparelhos].sort(
    (a, b) =>
      ordemAparelho(a) - ordemAparelho(b) ||
      (b.ultimoVisto ?? '').localeCompare(a.ultimoVisto ?? '') ||
      a.nome.localeCompare(b.nome),
  );
  return (
    <>
      <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5 }}>
        Aparelhos na VPN
      </Typography>
      {lista.map((a) => {
        const acessando = acessandoAgora(a);
        const outroDono = a.dono && a.dono !== eu ? ` · ${a.dono}` : '';
        let valor: string;
        let tom: Tone;
        if (acessando) {
          valor = 'acessando agora';
          tom = 'info';
        } else if (a.online) {
          valor = a.ultimoHandshake ? `online · acessou ${relativo(a.ultimoHandshake)}` : 'online';
          tom = 'success';
        } else {
          valor = a.ultimoVisto ? `offline · visto ${relativo(a.ultimoVisto)}` : 'offline';
          tom = 'neutral';
        }
        return (
          <Item
            key={a.id}
            rotulo={`${a.nome} · ${a.so}${outroDono}`}
            valor={valor}
            tom={tom}
            dica={`${a.ip} · trocados com o servidor desde a última conexão: ${bytes(a.recebidos + a.enviados)}`}
          />
        );
      })}
    </>
  );
}

/** Tailscale: estado deste servidor na tailnet e os aparelhos que acessam por ela. */
export function Vpn({ h }: Readonly<{ h: ServidorHost }>) {
  const t = h.rede.tailscale;
  return (
    <SectionCard title="VPN (Tailscale)" subtitle="Acesso de fora de casa a este servidor">
      <Box sx={coluna}>
        {t ? (
          <Item
            rotulo={`Este servidor (${t.ip})`}
            valor={t.online ? `online · ${t.paresOnline}/${t.pares} aparelhos` : t.estado}
            tom={t.online ? 'success' : 'error'}
          />
        ) : (
          <Item rotulo="Tailscale" valor="sem leitura" tom="neutral" />
        )}
        {t?.aparelhos && <AparelhosVpn aparelhos={t.aparelhos} eu={t.usuario} />}
      </Box>
    </SectionCard>
  );
}
