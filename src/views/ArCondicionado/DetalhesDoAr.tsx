import { useState } from 'react';
import { Alert, Box, Button, Link, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { arCondicionadoService } from '../../services/arCondicionado';
import type { ArAparelho, ArComando } from '../../types/arCondicionado';
import { fichaDoAr, resumoDaFicha } from './fichas';
import { MODOS_DO_COMANDO, modoDaSelecao, modoLegivel, reguaDoEsforco } from './apoio';
import { soDigitos, textoDoFiltro, wattsDaEtiqueta } from './cartaoDoAr';
import { horasDoLimite, limiteDaSelecao, OPCOES_DE_LIMITE } from './desligamento';
import { useGravacao } from './useGravacao';
import { mensagemDoErro } from '../../utils/erros';

function Etiqueta({
  aparelho,
  atual,
  aoGravar,
}: Readonly<{ aparelho: string; atual: number | null; aoGravar: () => void }>) {
  const [texto, setTexto] = useState(atual === null ? '' : String(atual));
  const [erro, setErro] = useState<string | null>(null);
  const salvar = () => {
    arCondicionadoService
      .definirPotenciaNominal(aparelho, wattsDaEtiqueta(texto))
      .then(() => {
        setErro(null);
        aoGravar();
      })
      .catch((e: unknown) => setErro(mensagemDoErro(e)));
  };
  return (
    <Stack spacing={1}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
        <TextField
          size="small"
          label="Potência da etiqueta (W)"
          value={texto}
          onChange={(e) => setTexto(soDigitos(e.target.value))}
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

function LimiteLigado({ a, aoGravar }: Readonly<{ a: ArAparelho; aoGravar: () => void }>) {
  const { gravando, erro, gravar } = useGravacao(aoGravar);
  return (
    <Stack spacing={1}>
      <TextField
        select
        size="small"
        label="Avisar se ficar ligado mais de"
        value={limiteDaSelecao(a.limiteLigadoHoras)}
        disabled={gravando}
        onChange={(e) => gravar(arCondicionadoService.definirLimiteLigado(a.aparelho, horasDoLimite(e.target.value)))}
      >
        {OPCOES_DE_LIMITE.map(({ valor, rotulo }) => (
          <MenuItem key={valor} value={valor}>
            {rotulo}
          </MenuItem>
        ))}
      </TextField>
      {erro && <Alert severity="warning">{erro}</Alert>}
    </Stack>
  );
}

interface DetalhesDoArProps {
  a: ArAparelho;
  enviando: boolean;
  enviar: (comando: Omit<ArComando, 'aparelho'>) => void;
  aoGravar: () => void;
}

export function DetalhesDoAr({ a, enviando, enviar, aoGravar }: Readonly<DetalhesDoArProps>) {
  const ficha = fichaDoAr(a.aparelho);
  const filtro = textoDoFiltro(a.filtro);
  return (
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
      <LimiteLigado a={a} aoGravar={aoGravar} />
      {filtro && (
        <Typography variant="body2" color="text.secondary">
          {filtro}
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
      <Etiqueta aparelho={a.aparelho} atual={a.potenciaNominal} aoGravar={aoGravar} />
    </Stack>
  );
}
