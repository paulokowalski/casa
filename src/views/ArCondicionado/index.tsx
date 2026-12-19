import { useCallback, useMemo, useState, type ReactNode } from 'react';
import {
  Alert,
  Box,
  Button,
  Collapse,
  IconButton,
  Link,
  MenuItem,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import { PageHeader } from '../../components/ui/PageHeader';
import { SectionCard } from '../../components/ui/SectionCard';
import { StatusPill } from '../../components/ui/StatusPill';
import { EmptyState } from '../../components/ui/EmptyState';
import { CorpoDaTela } from '../../components/ui/Coluna';
import { tones } from '../../styles/tokens';
import { arCondicionadoService } from '../../services/arCondicionado';
import type { ArAgora, ArAparelho, ArComando } from '../../types/arCondicionado';
import { fichaDoAr, resumoDaFicha } from './fichas';
import { ATUALIZAR_ANOS_MS, historicoDosAnos } from './periodos';
import { Secao } from '../Servidor/Secao';
import { isoLocal } from '../Servidor/formatos';
import { diasAtras } from '../../utils/format';
import { useTarifa } from '../Home/painel/useTarifa';
import { Tarifa } from '../Home/Cambio';
import {
  ATUALIZAR_AGORA_MS,
  ATUALIZAR_HISTORICO_MS,
  DIAS_NO_GRAFICO,
  esforcoDoCompressor,
  modoLegivel,
  MODOS_DO_COMANDO,
  modoDaSelecao,
  proximaTemperatura,
  type TemperaturaPendente,
  reguaDoEsforco,
  resumoDeHoje,
  rotuloDoEsforco,
  severidadeDoAlerta,
} from './apoio';
import { grauOuTraco } from './rotulos';
import { useLeitura } from './useLeitura';
import { Consumo } from './Consumo';
import { QuandoFicamLigados } from './QuandoFicamLigados';

function Etiqueta({
  aparelho,
  atual,
  aoGravar,
}: Readonly<{ aparelho: string; atual: number | null; aoGravar: () => void }>) {
  const [texto, setTexto] = useState(atual === null ? '' : String(atual));
  const [erro, setErro] = useState<string | null>(null);
  const salvar = () => {
    const watts = texto.trim() === '' ? null : Number(texto);
    arCondicionadoService
      .definirPotenciaNominal(aparelho, watts)
      .then(() => {
        setErro(null);
        aoGravar();
      })
      .catch((e: Error) => setErro(e.message));
  };
  return (
    <Stack spacing={1}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <TextField
          size="small"
          label="Potência da etiqueta (W)"
          value={texto}
          onChange={(e) => setTexto(e.target.value.replace(/\D/g, ''))}
          slotProps={{ htmlInput: { inputMode: 'numeric' } }}
          helperText="Vale como 100% do esforço até o ar ter 10 h medidas. Vazio apaga."
        />
        <Button variant="outlined" onClick={salvar} sx={{ alignSelf: 'flex-start', mt: 0.25 }}>
          Salvar etiqueta
        </Button>
      </Stack>
      {erro && <Alert severity="warning">{erro}</Alert>}
    </Stack>
  );
}

function CartaoDoAr({ a, tarifa, aoEnviar }: Readonly<{ a: ArAparelho; tarifa: number; aoEnviar: () => void }>) {
  const esforco = esforcoDoCompressor(a.esforco);
  const ficha = fichaDoAr(a.aparelho);
  const [enviando, setEnviando] = useState(false);
  const [retorno, setRetorno] = useState<{ ok: boolean; texto: string } | null>(null);
  const [pendente, setPendente] = useState<TemperaturaPendente | null>(null);
  const [detalhes, setDetalhes] = useState(false);
  const enviar = (c: Omit<ArComando, 'aparelho'>) => {
    setEnviando(true);
    arCondicionadoService
      .comando({ aparelho: a.aparelho, ...c })
      .then(() => {
        if (c.temperatura !== undefined) setPendente({ de: a.ajustado, valor: c.temperatura });
        setRetorno({ ok: true, texto: 'Comando enviado. A leitura atualiza em até 1 minuto.' });
        aoEnviar();
      })
      .catch((e: Error) => setRetorno({ ok: false, texto: e.message }))
      .finally(() => setEnviando(false));
  };
  const temperatura = (passo: number) =>
    enviar({ acao: 'TEMPERATURA', temperatura: proximaTemperatura(a.ajustado, pendente, passo) });
  const idDetalhes = `detalhes-${a.aparelho}`;
  return (
    <SectionCard
      title={a.nome}
      action={<StatusPill tone={a.ligado ? 'brand' : 'neutral'}>{modoLegivel(a.modo)}</StatusPill>}
    >
      <Stack spacing={2} aria-label={`Situação de ${a.nome}`} role="group">
        <Stack spacing={2} role="group" aria-label={`Comandos de ${a.nome}`}>
          <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <Box>
              <Typography variant="caption">Ambiente</Typography>
              <Typography variant="h2" component="p">
                {grauOuTraco(a.ambiente)}
              </Typography>
            </Box>
            <Stack
              direction="row"
              sx={{ alignItems: 'center', border: 1, borderColor: 'divider', borderRadius: 999, p: 0.25 }}
            >
              <IconButton
                aria-label={`Baixar temperatura de ${a.nome}`}
                disabled={enviando}
                onClick={() => temperatura(-1)}
              >
                <RemoveIcon />
              </IconButton>
              <Box sx={{ textAlign: 'center', minWidth: 64 }}>
                <Typography variant="caption" sx={{ display: 'block', lineHeight: 1.2 }}>
                  Ajustado
                </Typography>
                <Typography variant="subtitle1" component="span" sx={{ fontWeight: 600 }}>
                  {grauOuTraco(a.ajustado)}
                </Typography>
              </Box>
              <IconButton
                aria-label={`Subir temperatura de ${a.nome}`}
                disabled={enviando}
                onClick={() => temperatura(1)}
              >
                <AddIcon />
              </IconButton>
            </Stack>
          </Stack>

          <Box>
            <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
              <Typography variant="caption">Esforço do compressor</Typography>
              <Typography variant="caption" sx={{ fontWeight: 600, color: tones[esforco.tom].fg }}>
                {rotuloDoEsforco(esforco.rotulo, a.minutosNoMaximo, a.potencia)}
              </Typography>
            </Stack>
            <Box
              role="meter"
              aria-label={`Esforço do compressor de ${a.nome}`}
              aria-valuenow={esforco.percentual}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuetext={esforco.rotulo}
              sx={{ height: 6, borderRadius: 1, bgcolor: 'action.hover', overflow: 'hidden', mt: 0.5 }}
            >
              <Box sx={{ height: '100%', width: `${esforco.percentual}%`, bgcolor: tones[esforco.tom].solid }} />
            </Box>
          </Box>

          <Typography variant="body2" color="text.secondary">
            Hoje:{' '}
            <Box component="strong" sx={{ color: 'text.primary' }}>
              {resumoDeHoje(a.minutosLigadoHoje, a.kwhHoje, a.desatualizado, tarifa)}
            </Box>
          </Typography>

          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
            <Button
              variant={a.ligado ? 'outlined' : 'contained'}
              disabled={enviando}
              onClick={() => enviar({ acao: a.ligado ? 'DESLIGAR' : 'LIGAR' })}
            >
              {a.ligado ? 'Desligar' : 'Ligar'}
            </Button>
            <Button
              aria-expanded={detalhes}
              aria-controls={idDetalhes}
              onClick={() => setDetalhes(!detalhes)}
              endIcon={
                <ExpandMoreRoundedIcon sx={{ transform: detalhes ? 'rotate(180deg)' : 'none', transition: '0.2s' }} />
              }
            >
              Detalhes
            </Button>
          </Stack>

          {retorno && (
            <Alert severity={retorno.ok ? 'success' : 'warning'} onClose={() => setRetorno(null)}>
              {retorno.texto}
            </Alert>
          )}

          <Collapse in={detalhes} id={idDetalhes}>
            <Stack spacing={1.5}>
              <TextField
                select
                size="small"
                label="Modo"
                value={modoDaSelecao(a.modo)}
                disabled={enviando}
                onChange={(e) => enviar({ acao: 'MODO', modo: e.target.value })}
              >
                {MODOS_DO_COMANDO.map((m) => (
                  <MenuItem key={m} value={m}>
                    {modoLegivel(m)}
                  </MenuItem>
                ))}
              </TextField>
              {a.filtro !== null && (
                <Typography variant="body2" color="text.secondary">
                  Filtro {Math.round(a.filtro)}%
                </Typography>
              )}
              <Typography variant="caption" color="text.secondary">
                Esforço: {reguaDoEsforco(a.potenciaNominal, a.referencia)}
              </Typography>
              {ficha && (
                <Box>
                  <Typography variant="caption">{ficha.modelo}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {resumoDaFicha(ficha)}
                  </Typography>
                  <Link
                    href={ficha.manual}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="body2"
                    aria-label={`Manual do usuário de ${a.nome} (LG)`}
                  >
                    Manual do usuário (LG)
                  </Link>
                </Box>
              )}
              <Etiqueta aparelho={a.aparelho} atual={a.potenciaNominal} aoGravar={aoEnviar} />
            </Stack>
          </Collapse>
        </Stack>
      </Stack>
    </SectionCard>
  );
}

function Alertas({ agora }: Readonly<{ agora: ArAgora }>) {
  if (agora.alertas.length === 0) return null;
  return (
    <Stack component="section" aria-label="Alertas" spacing={1}>
      {agora.alertas.map((al) => (
        <Alert key={al.aparelho + al.tipo} severity={severidadeDoAlerta(al.nivel)}>
          <strong>{al.titulo}</strong> {al.detalhe}
        </Alert>
      ))}
    </Stack>
  );
}

function Cartoes({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
        gap: 2,
        alignItems: 'start',
      }}
    >
      {children}
    </Box>
  );
}

export function ArCondicionadoView() {
  const lerAgora = useCallback(() => arCondicionadoService.agora(), []);
  const lerDias = useCallback(
    () => arCondicionadoService.dias(diasAtras(DIAS_NO_GRAFICO - 1), isoLocal(new Date())),
    [],
  );
  const lerHoras = useCallback(
    () => arCondicionadoService.horas(diasAtras(DIAS_NO_GRAFICO - 1), isoLocal(new Date())),
    [],
  );
  const lerAnos = useCallback(() => historicoDosAnos(arCondicionadoService.dias, new Date().getFullYear()), []);
  const agora = useLeitura(lerAgora, ATUALIZAR_AGORA_MS);
  const dias = useLeitura(lerDias, ATUALIZAR_HISTORICO_MS);
  const horas = useLeitura(lerHoras, ATUALIZAR_HISTORICO_MS);
  const anos = useLeitura(lerAnos, ATUALIZAR_ANOS_MS);
  const { tarifa, setTarifa } = useTarifa(true);

  const aparelhos = useMemo(() => agora.valor?.aparelhos ?? [], [agora.valor]);
  const nomes = useMemo<[string, string][]>(() => aparelhos.map((a) => [a.aparelho, a.nome]), [aparelhos]);

  return (
    <CorpoDaTela>
      <PageHeader
        title="Ar-condicionado"
        subtitle="Leituras do Home Assistant a cada minuto"
        actions={<Tarifa tarifa={tarifa} setTarifa={setTarifa} />}
      />

      {agora.valor && <Alertas agora={agora.valor} />}

      <Secao id="ar-agora" titulo="Agora" erro={agora.erro}>
        {!agora.valor && !agora.erro && <Skeleton variant="rounded" height={180} />}
        {agora.valor && aparelhos.length === 0 && <EmptyState compact message="Nenhum ar enviou leitura ainda." />}
        {aparelhos.length > 0 && (
          <Cartoes>
            {aparelhos.map((a) => (
              <CartaoDoAr key={a.aparelho} a={a} tarifa={tarifa} aoEnviar={agora.atualizar} />
            ))}
          </Cartoes>
        )}
      </Secao>

      <Consumo
        dias={dias.valor}
        anos={anos.valor}
        erroDias={dias.erro}
        erroAnos={anos.erro}
        nomes={nomes}
        tarifa={tarifa}
      />

      <QuandoFicamLigados horas={horas.valor} erro={horas.erro} />
    </CorpoDaTela>
  );
}
