import { Box, Button, DialogActions, DialogTitle, IconButton, Stack, Tab, Tabs, Typography } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { nomeSemMarcacao, valorParcelaDe, type InfoCancelamento } from '../../../lib/financas/parcelas';
import type { AbaTransacao } from '../../../lib/financas/transacao';
import type { Parcela } from '../../../types/financas';
import { formatCurrency } from '../../../utils/format';
import { BotaoComEspera } from '../../../components/ui/BotaoComEspera';

function TituloDaTransacao({ parcela }: Readonly<{ parcela: Parcela | null }>) {
  if (!parcela) return <>Nova transação</>;
  const valorDaParcela = valorParcelaDe(parcela.valorTotal, parcela.numeroTotalParcela);
  return (
    <>
      Editar transação
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, fontWeight: 400 }}>
        {nomeSemMarcacao(parcela.nomeCompra)} · {formatCurrency(parcela.valorTotal)} em {parcela.numeroTotalParcela}x de{' '}
        {formatCurrency(valorDaParcela)} · {parcela.nomeCartao}
      </Typography>
    </>
  );
}

interface CabecalhoProps {
  parcela: Parcela | null;
  comAbas: boolean;
  salvando: boolean;
  aoFechar: () => void;
}

export function CabecalhoDaTransacao({ parcela, comAbas, salvando, aoFechar }: Readonly<CabecalhoProps>) {
  return (
    <DialogTitle
      sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2, pb: comAbas ? 0 : 2 }}
    >
      <Box sx={{ minWidth: 0 }}>
        <TituloDaTransacao parcela={parcela} />
      </Box>
      <IconButton aria-label="Fechar" onClick={aoFechar} disabled={salvando} size="small">
        <CloseIcon />
      </IconButton>
    </DialogTitle>
  );
}

interface AbasProps {
  aba: AbaTransacao;
  cancelada: boolean;
  aoTrocar: (aba: AbaTransacao) => void;
}

export function AbasDaTransacao({ aba, cancelada, aoTrocar }: Readonly<AbasProps>) {
  return (
    <Tabs
      value={aba}
      onChange={(_e, nova: AbaTransacao) => aoTrocar(nova)}
      sx={{ px: 3, borderBottom: 1, borderColor: 'divider' }}
    >
      <Tab value="dados" label="Dados da compra" />
      <Tab
        value="cancelar"
        label={cancelada ? 'Cancelamento' : 'Cancelar parcelas'}
        sx={{ color: 'error.main', '&.Mui-selected': { color: 'error.main' } }}
      />
    </Tabs>
  );
}

interface RodapeProps {
  aba: AbaTransacao;
  cancelamento: InfoCancelamento | null;
  salvando: boolean;
  rotuloDoSalvar: string;
  rotuloDoCancelar: string;
  cancelarDesabilitado: boolean;
  aoFechar: () => void;
  aoSalvar: () => void;
  aoCancelar: () => void;
  aoReverter: () => void;
}

export function RodapeDaTransacao({
  aba,
  cancelamento,
  salvando,
  rotuloDoSalvar,
  rotuloDoCancelar,
  cancelarDesabilitado,
  aoFechar,
  aoSalvar,
  aoCancelar,
  aoReverter,
}: Readonly<RodapeProps>) {
  const reversivel = aba === 'cancelar' && cancelamento !== null;
  return (
    <DialogActions sx={{ justifyContent: reversivel ? 'space-between' : 'flex-end', flexWrap: 'wrap' }}>
      {reversivel && (
        <Button onClick={aoReverter} disabled={salvando} color="inherit">
          Reverter cancelamento ({cancelamento.totalOriginal}x)
        </Button>
      )}
      <Stack direction="row" spacing={1}>
        <Button variant="outlined" onClick={aoFechar} disabled={salvando}>
          Fechar
        </Button>
        {aba === 'dados' ? (
          <BotaoComEspera onClick={aoSalvar} ocupado={salvando}>
            {rotuloDoSalvar}
          </BotaoComEspera>
        ) : (
          <BotaoComEspera color="error" onClick={aoCancelar} disabled={cancelarDesabilitado} ocupado={salvando}>
            {rotuloDoCancelar}
          </BotaoComEspera>
        )}
      </Stack>
    </DialogActions>
  );
}
