import { useCallback, type ReactNode } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { AvisoErro } from '../../../components/ui/AvisoErro';
import { Carregando } from '../../../components/ui/Carregando';
import { crescimentoApi } from '../../../services/crescimento';
import { cor } from '../estilo';
import { dataCurta } from '../formato';
import { useCarregar } from '../useCarregar';
import { marcosSemRegistro, medidasParaLevar, primeiros, vacinasParaLevar } from './levarAConsulta';
import { PerguntasDaFamilia } from './PerguntasDaFamilia';
import type { Alerta } from '../../../types/crescimento';
import type { PropsAba } from '..';

async function medidasDesdeAConsulta(criancaId: string) {
  const [consultas, medicoes] = await Promise.all([
    crescimentoApi.linhaDoTempo(criancaId, { tipo: 'CONSULTA', tamanho: 1 }),
    crescimentoApi.medicoes(criancaId),
  ]);
  const ultima = consultas.itens[0]?.data ?? null;
  return { ultima, medidas: medidasParaLevar(medicoes, ultima) };
}

function Parte({ titulo, children }: Readonly<{ titulo: string; children: ReactNode }>) {
  return (
    <Box component="section" aria-label={titulo} sx={{ py: 1.5, borderTop: `1px solid ${cor.borda}` }}>
      <Typography component="h3" sx={{ fontWeight: 700, mb: 0.5 }}>
        {titulo}
      </Typography>
      {children}
    </Box>
  );
}

function ParteCarregada<T>({
  titulo,
  carregar,
  versao,
  children,
}: Readonly<{ titulo: string; carregar: () => Promise<T>; versao: number; children: (dados: T) => ReactNode }>) {
  const { dados, erro, recarregar } = useCarregar(carregar, versao);
  return (
    <Parte titulo={titulo}>
      {erro && !dados && <AvisoErro mensagem={erro} tentar={recarregar} />}
      {!erro && !dados && <Carregando />}
      {dados && children(dados)}
    </Parte>
  );
}

function Nada({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <Typography variant="body2" color="text.secondary">
      {children}
    </Typography>
  );
}

function ListaCurta({
  itens,
  vazia,
  verTudo,
  abrir,
}: Readonly<{ itens: string[]; vazia: string; verTudo: string; abrir: () => void }>) {
  const { mostrar, resto } = primeiros(itens);
  if (itens.length === 0) return <Nada>{vazia}</Nada>;
  return (
    <>
      <Box component="ul" sx={{ m: 0, pl: 2.5 }}>
        {mostrar.map((texto) => (
          <li key={texto}>{texto}</li>
        ))}
      </Box>
      <Button onClick={abrir} sx={{ ml: -1 }}>
        {resto > 0 ? `Mais ${resto} · ${verTudo}` : verTudo}
      </Button>
    </>
  );
}

function MedidasDesdeAConsulta({ ultima, medidas }: Readonly<Awaited<ReturnType<typeof medidasDesdeAConsulta>>>) {
  const desde = ultima ? `desde a consulta de ${dataCurta(ultima)}` : 'ainda';
  if (medidas.length === 0) return <Nada>Nenhuma medida {desde}.</Nada>;
  return (
    <Stack spacing={0.5}>
      {ultima && <Nada>Mudou {desde}:</Nada>}
      {medidas.map((m) => (
        <Typography key={m.rotulo}>
          <strong>{m.rotulo}:</strong> {m.antes && `${m.antes} → `}
          {m.valor} {m.percentil && `(${m.percentil})`} em {dataCurta(m.data)}
        </Typography>
      ))}
    </Stack>
  );
}

function AlertasDaCrianca({ alertas }: Readonly<{ alertas: Alerta[] }>) {
  if (alertas.length === 0) return <Nada>Nenhum alerta nas medidas.</Nada>;
  return (
    <Stack spacing={1}>
      {alertas.map((a) => (
        <Box key={`${a.codigo}-${a.indicador}`}>
          <Typography sx={{ fontWeight: 600 }}>{a.titulo}</Typography>
          <Nada>{a.texto}</Nada>
        </Box>
      ))}
    </Stack>
  );
}

export function LevarAConsulta({ crianca, versao, ir }: Readonly<Pick<PropsAba, 'crianca' | 'versao' | 'ir'>>) {
  const { id } = crianca;
  return (
    <Box component="section" aria-labelledby="t-levar" sx={{ bgcolor: cor.papel, borderRadius: '22px', p: 2 }}>
      <Typography id="t-levar" component="h2" sx={{ fontWeight: 700, mb: 1.5 }}>
        Levar à consulta
      </Typography>
      <Parte titulo="Perguntas da família">
        <PerguntasDaFamilia criancaId={id} podeEditar={crianca.podeEditar} />
      </Parte>
      <ParteCarregada titulo="Medidas" carregar={useCallback(() => medidasDesdeAConsulta(id), [id])} versao={versao}>
        {(dados) => <MedidasDesdeAConsulta {...dados} />}
      </ParteCarregada>
      <ParteCarregada titulo="Alertas" carregar={useCallback(() => crescimentoApi.resumo(id), [id])} versao={versao}>
        {({ alertas }) => <AlertasDaCrianca alertas={alertas} />}
      </ParteCarregada>
      <ParteCarregada
        titulo="Vacinas pendentes"
        carregar={useCallback(() => crescimentoApi.vacinas(id), [id])}
        versao={versao}
      >
        {(vacinas) => (
          <ListaCurta
            itens={vacinasParaLevar(vacinas)}
            vazia="Nenhuma vacina pendente."
            verTudo="Ver vacinas"
            abrir={() => ir('vacinas')}
          />
        )}
      </ParteCarregada>
      <ParteCarregada
        titulo="Marcos sem registro"
        carregar={useCallback(() => crescimentoApi.marcos(id), [id])}
        versao={versao}
      >
        {(marcos) => (
          <ListaCurta
            itens={marcosSemRegistro(marcos)}
            vazia="Nenhum marco de fases anteriores sem registro."
            verTudo="Ver marcos"
            abrir={() => ir('marcos')}
          />
        )}
      </ParteCarregada>
    </Box>
  );
}
