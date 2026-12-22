import { Box } from '@mui/material';
import type { Simulacao } from '../../../lib/financas/analise';
import type { InfoCancelamento } from '../../../lib/financas/parcelas';
import type { DadosDaCompra } from '../../../lib/financas/transacao';
import type { Item, TipoDeLancamento } from '../../../types/financas';
import { CamposDaCompra } from './CamposDaCompra';
import { ImpactoCompra } from './ImpactoCompra';

interface AbaDosDadosProps {
  dados: DadosDaCompra;
  mudar: <K extends keyof DadosDaCompra>(campo: K, valor: DadosDaCompra[K]) => void;
  edicao: boolean;
  cancelamento: InfoCancelamento | null;
  categorias: Item[];
  tiposLancamento: TipoDeLancamento[];
  simulacao: Simulacao | null;
}

export function AbaDosDados({
  dados,
  mudar,
  edicao,
  cancelamento,
  categorias,
  tiposLancamento,
  simulacao,
}: Readonly<AbaDosDadosProps>) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: simulacao ? 'minmax(0, 1.25fr) minmax(0, 1fr)' : '1fr' },
      }}
    >
      <CamposDaCompra
        dados={dados}
        mudar={mudar}
        modo={edicao ? 'edicao' : 'nova'}
        cancelamento={cancelamento}
        categorias={categorias}
        tiposLancamento={tiposLancamento}
      />
      {simulacao && <ImpactoCompra simulacao={simulacao} numeroParcelas={dados.numeroParcelas} />}
    </Box>
  );
}
