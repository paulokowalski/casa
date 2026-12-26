import { useMemo } from 'react';
import {
  Alert,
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
import BlockOutlinedIcon from '@mui/icons-material/BlockOutlined';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import { MenuDeAcoes, type AcaoDoMenu } from '../../components/ui/MenuDeAcoes';
import { StatusPill } from '../../components/ui/StatusPill';
import { FichaDeCampos } from '../../components/ui/FichaDeCampos';
import { GraficoDePrecos } from '../../components/monitoramento/GraficoDePrecos';
import { MenuDoMonitorado } from '../../components/monitoramento/MenuDoMonitorado';
import { CartaoMonitorado } from '../../components/monitoramento/Monitorados';
import { ResumoDePrecos } from '../../components/monitoramento/ResumoDePrecos';
import { ValeComprar } from '../../components/monitoramento/ValeComprar';
import type { OfertaPreco, ProdutoMonitorado } from '../../types/precos';
import { maisBaratoQueOPago } from '../../lib/precos';
import { textoDaVigia } from './compraDeProduto';
import { brl, fichaDoProduto, idDoCartao, regraAlerta, rodapeDaMedia } from './apoio';
import {
  avisoDeFalhas,
  pontosDoGrafico,
  precoDeAgora,
  rodapeDoMenor,
  semBuscas,
  textoDoCashback,
} from './telaDePrecos';

const ICONE_ERRADO = <BlockOutlinedIcon fontSize="small" />;

const comprei = (onClick: () => void): AcaoDoMenu => ({
  rotulo: 'Comprei',
  icone: <ShoppingBagOutlinedIcon fontSize="small" />,
  onClick,
});

function OfertasPorFonte({
  ofertas,
  onAnuncioErrado,
  onComprei,
}: Readonly<{
  ofertas: OfertaPreco[];
  onAnuncioErrado: (titulo: string) => void;
  onComprei: (oferta: OfertaPreco) => void;
}>) {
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
              <TableCell padding="none" aria-label="Ações" />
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
                  {o.cashback && (
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: 'block', whiteSpace: 'normal', fontWeight: 400 }}
                    >
                      {textoDoCashback(o)}
                    </Typography>
                  )}
                </TableCell>
                <TableCell
                  sx={{ display: { xs: 'none', md: 'table-cell' }, color: 'text.secondary', overflowWrap: 'anywhere' }}
                >
                  {o.titulo ?? '—'}
                </TableCell>
                <TableCell padding="none" align="right">
                  <MenuDeAcoes
                    rotulo={`Ações da oferta ${o.fonte}`}
                    acoes={[
                      comprei(() => onComprei(o)),
                      ...(o.titulo
                        ? [
                            {
                              rotulo: 'Não é este produto',
                              icone: ICONE_ERRADO,
                              onClick: () => onAnuncioErrado(o.titulo ?? ''),
                            },
                          ]
                        : []),
                    ]}
                  />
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
  onAnuncioErrado: (p: ProdutoMonitorado, titulo: string) => void;
  onComprei: (p: ProdutoMonitorado, oferta?: OfertaPreco) => void;
}

export function MenuProduto({
  produto,
  onEditar,
  onPausar,
  onExcluir,
  onAnuncioErrado,
  onComprei,
}: Readonly<{ produto: ProdutoMonitorado } & AcoesProduto>) {
  const menor = produto.resumo?.minimo.titulo;
  return (
    <MenuDoMonitorado
      rotulo={`Ações do produto ${produto.nome}`}
      ativo={produto.ativo}
      primeiras={[
        comprei(() => onComprei(produto, produto.resumo?.ultimo)),
        ...(menor
          ? [
              {
                rotulo: 'O menor já visto não é este produto',
                icone: ICONE_ERRADO,
                onClick: () => onAnuncioErrado(produto, menor),
              },
            ]
          : []),
      ]}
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
  minimoDaMedia,
  ...acoes
}: Readonly<{ produto: ProdutoMonitorado; porDia: boolean; minimoDaMedia: number } & AcoesProduto>) {
  const r = produto.resumo;
  const falhas = avisoDeFalhas(produto.falhasSeguidas);
  const vigia = textoDaVigia(produto);
  const pontos = useMemo(() => pontosDoGrafico(produto.pontos), [produto.pontos]);

  return (
    <CartaoMonitorado
      id={idDoCartao(produto.id)}
      titulo={produto.nome}
      subtitulo={regraAlerta(produto)}
      menu={<MenuProduto produto={produto} {...acoes} />}
      ficha={
        <>
          <FichaDeCampos itens={fichaDoProduto(produto)} />
          {vigia && <Alert severity={maisBaratoQueOPago(produto) ? 'success' : 'info'}>{vigia}</Alert>}
        </>
      }
      semBuscas={semBuscas(produto)}
    >
      {r && (
        <>
          {falhas && <Alert severity="warning">{falhas}</Alert>}
          <ValeComprar
            precoAlvo={produto.precoAlvo}
            trintaDias={r.trintaDias}
            agora={r.recente ? r.ultimo.preco : null}
            formatar={brl}
          />
          <ResumoDePrecos
            formatar={brl}
            agora={precoDeAgora(r)}
            menor={{ valor: r.minimo.preco, rodape: rodapeDoMenor(r.minimo) }}
            media={{
              rotulo: 'Média 30 dias',
              valor: r.media30Dias,
              rodape: rodapeDaMedia(r, minimoDaMedia),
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
            <OfertasPorFonte
              ofertas={r.fontes}
              onAnuncioErrado={(t) => acoes.onAnuncioErrado(produto, t)}
              onComprei={(oferta) => acoes.onComprei(produto, oferta)}
            />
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
