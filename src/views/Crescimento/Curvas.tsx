import { useMemo, useState, useCallback } from 'react';
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { EmptyState } from '../../components/ui/EmptyState';
import { crescimentoApi } from '../../services/crescimento';
import { Carregando } from '../../components/ui/Carregando';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { acento, cor } from './estilo';
import { dataCurta, percentil } from './formato';
import { useCarregar } from './useCarregar';
import type { Indicador } from '../../types/crescimento';
import type { PropsAba } from '.';
import { doMaisNovo, linhasDaCurva } from './linhasDaCurva';
import { GraficoDaCurva } from './GraficoDaCurva';

const INDICADORES: { id: Indicador; rotulo: string }[] = [
  { id: 'PESO', rotulo: 'Peso' },
  { id: 'COMPRIMENTO', rotulo: 'Altura' },
  { id: 'PERIMETRO', rotulo: 'Cabeça' },
];

export function Curvas({ crianca, versao }: Readonly<PropsAba>) {
  const [indicador, setIndicador] = useState<Indicador>('PESO');
  const {
    dados: curva,
    erro,
    recarregar,
  } = useCarregar(
    useCallback(() => crescimentoApi.curva(crianca.id, indicador), [crianca.id, indicador]),
    versao,
  );
  const forte = acento(crianca.sexo).forte;

  const linhas = useMemo(() => linhasDaCurva(curva), [curva]);

  return (
    <Box>
      <ToggleButtonGroup
        exclusive
        size="small"
        value={indicador}
        onChange={(_e, v: Indicador | null) => v && setIndicador(v)}
        sx={{ mb: 2 }}
        aria-label="Medida"
      >
        {INDICADORES.map((i) => (
          <ToggleButton key={i.id} value={i.id} sx={{ px: 2 }}>
            {i.rotulo}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
      {erro && !curva ? (
        <AvisoErro mensagem={erro} tentar={recarregar} />
      ) : !curva ? (
        <Carregando linhas={1} />
      ) : (
        <>
          <Box sx={{ bgcolor: cor.papel, borderRadius: '16px', p: { xs: 1, sm: 2 } }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1, px: 1 }}>
              {curva.nome} ({curva.unidade}) pela idade{curva.idadeCorrigida ? ' corrigida' : ''}. A faixa verde vai do
              percentil 15 ao 85; as linhas tracejadas marcam P3 e P97.
            </Typography>
            <Box sx={{ height: { xs: 300, sm: 400 } }}>
              <GraficoDaCurva linhas={linhas} unidade={curva.unidade} forte={forte} />
            </Box>
          </Box>
          {curva.pontos.length > 0 && (
            <Box sx={{ mt: 2, bgcolor: cor.papel, borderRadius: '16px', overflowX: 'auto' }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Data</TableCell>
                    <TableCell align="right">{curva.unidade}</TableCell>
                    <TableCell align="right">Percentil</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {doMaisNovo(curva.pontos).map((p) => (
                    <TableRow key={p.data + p.valor}>
                      <TableCell>
                        {dataCurta(p.data)}
                        {p.nascimento && ' (nascimento)'}
                      </TableCell>
                      <TableCell align="right">{p.valor.toLocaleString('pt-BR')}</TableCell>
                      <TableCell align="right">{percentil(p.percentil)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          )}
          {curva.pontos.length === 0 && (
            <EmptyState message="Nenhuma medida ainda: registre uma pesagem no diário." compact />
          )}
        </>
      )}
    </Box>
  );
}
