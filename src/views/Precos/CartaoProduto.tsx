import { useMemo } from 'react';
import {
  Box,
  Link,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { StatusPill } from '../../components/ui/StatusPill';
import { FichaDeCampos } from '../../components/ui/FichaDeCampos';
import { GraficoDePrecos } from '../../components/monitoramento/GraficoDePrecos';
import { MenuDoMonitorado } from '../../components/monitoramento/MenuDoMonitorado';
import { CartaoMonitorado } from '../../components/monitoramento/Monitorados';
import { ResumoDePrecos } from '../../components/monitoramento/ResumoDePrecos';
import type { OfertaPreco, ProdutoMonitorado } from '../../types/precos';
import { brl, fichaDoProduto, regraAlerta, rodapeDaMedia } from './apoio';
import { pontosDoGrafico, rodapeDoAgora, rodapeDoMenor } from './telaDePrecos';

function OfertasPorFonte({ ofertas }: Readonly<{ ofertas: OfertaPreco[] }>) {
  return (
    <Box>
      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        Última busca em cada fonte
      </Typography>
      <TableContainer>
        <Table size="small" aria-label="Melhor oferta de cada fonte na última busca">
          <TableHead>
            <TableRow>
              <TableCell>Fonte</TableCell>
              <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Loja</TableCell>
              <TableCell align="right">Preço</TableCell>
              <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>Anúncio</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {ofertas.map((o, i) => (
              <TableRow key={o.fonte}>
                <TableCell>
                  <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', columnGap: 1, rowGap: 0.5 }}>
                    {o.fonte}
                    {i === 0 && ofertas.length > 1 && <StatusPill tone="success">Mais barato</StatusPill>}
                  </Stack>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: { xs: 'block', sm: 'none' }, overflowWrap: 'anywhere' }}
                  >
                    {o.loja ?? '—'}
                  </Typography>
                </TableCell>
                <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>{o.loja ?? '—'}</TableCell>
                <TableCell align="right" sx={{ fontWeight: i === 0 ? 700 : 500, whiteSpace: 'nowrap' }}>
                  {o.url ? (
                    <Link href={o.url} target="_blank" rel="noopener noreferrer" underline="hover">
                      {brl(o.preco)}
                    </Link>
                  ) : (
                    brl(o.preco)
                  )}
                </TableCell>
                <TableCell
                  sx={{ display: { xs: 'none', md: 'table-cell' }, color: 'text.secondary', overflowWrap: 'anywhere' }}
                >
                  {o.titulo ?? '—'}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}

export interface AcoesProduto {
  onEditar: (p: ProdutoMonitorado) => void;
  onPausar: (p: ProdutoMonitorado) => void;
  onExcluir: (p: ProdutoMonitorado) => void;
}

export function MenuProduto({
  produto,
  onEditar,
  onPausar,
  onExcluir,
}: Readonly<{ produto: ProdutoMonitorado } & AcoesProduto>) {
  return (
    <MenuDoMonitorado
      rotulo={`Ações do produto ${produto.nome}`}
      ativo={produto.ativo}
      onEditar={() => onEditar(produto)}
      onPausar={() => onPausar(produto)}
      onExcluir={() => onExcluir(produto)}
    />
  );
}

const LINHA_PRECO = [{ chave: 'preco', rotulo: 'Preço' }];

export function CartaoProduto({
  produto,
  porDia,
  ...acoes
}: Readonly<{ produto: ProdutoMonitorado; porDia: boolean } & AcoesProduto>) {
  const r = produto.resumo;
  const pontos = useMemo(() => pontosDoGrafico(produto.pontos), [produto.pontos]);

  return (
    <CartaoMonitorado
      id={`produto-${produto.id}`}
      titulo={produto.nome}
      subtitulo={regraAlerta(produto)}
      menu={<MenuProduto produto={produto} {...acoes} />}
      ficha={<FichaDeCampos itens={fichaDoProduto(produto)} />}
      semBuscas={r ? null : 'Ainda sem buscas: o robô confere os produtos novos a cada minuto.'}
    >
      {r && (
        <>
          <ResumoDePrecos
            formatar={brl}
            agora={{
              valor: r.ultimo.preco,
              rodape: rodapeDoAgora(r.ultimo),
            }}
            menor={{ valor: r.minimo.preco, rodape: rodapeDoMenor(r.minimo) }}
            media={{
              rotulo: 'Média 30 dias',
              valor: r.media30Dias,
              rodape: rodapeDaMedia(r),
            }}
            alvo={produto.precoAlvo}
          />
          <GraficoDePrecos
            dados={pontos}
            linhas={LINHA_PRECO}
            alvo={produto.precoAlvo}
            porDia={porDia}
            formatar={brl}
            larguraEixo={80}
            nomeNaDica={(_l, ponto) => (typeof ponto?.loja === 'string' ? ponto.loja : 'Preço')}
          />
          {r.fontes?.length > 0 ? (
            <OfertasPorFonte ofertas={r.fontes} />
          ) : (
            r.ultimo.url && (
              <Typography variant="body2">
                {r.ultimo.titulo && (
                  <Box component="span" sx={{ color: 'text.secondary' }}>
                    {r.ultimo.titulo} ·{' '}
                  </Box>
                )}
                <Link href={r.ultimo.url} target="_blank" rel="noopener noreferrer" underline="hover">
                  Abrir a melhor oferta
                </Link>
              </Typography>
            )
          )}
        </>
      )}
    </CartaoMonitorado>
  );
}
