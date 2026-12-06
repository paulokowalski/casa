import type { ReactNode } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { SectionCard } from '../ui/SectionCard';
import { EmptyState } from '../ui/EmptyState';
import { Carregando } from '../ui/Carregando';

interface ListaDeMonitoradosProps {
  carregando: boolean;
  vazio: boolean;
  mensagemVazio: string;
  rotuloNovo: string;
  onNovo: () => void;
  children: ReactNode;
}

/** Os cartões dos itens ativos, ou o carregando da primeira leitura, ou o vazio com o botão de cadastrar. */
export function ListaDeMonitorados({
  carregando,
  vazio,
  mensagemVazio,
  rotuloNovo,
  onNovo,
  children,
}: Readonly<ListaDeMonitoradosProps>) {
  if (carregando) return <Carregando linhas={4} />;
  if (vazio)
    return (
      <SectionCard>
        <EmptyState
          message={mensagemVazio}
          action={
            <Button variant="contained" startIcon={<AddIcon />} onClick={onNovo}>
              {rotuloNovo}
            </Button>
          }
        />
      </SectionCard>
    );
  return <>{children}</>;
}

interface CartaoMonitoradoProps {
  /** id do elemento, alvo do clique nos Destaques do topo. */
  id: string;
  titulo: string;
  subtitulo: string;
  menu: ReactNode;
  /** Configuração do item (o que o robô busca), sempre visível. */
  ficha: ReactNode;
  /** Ainda não há buscas: mostra esta mensagem no lugar dos números. */
  semBuscas: string | null;
  children: ReactNode;
}

/** Cartão de um item monitorado: configuração em cima e, quando já há buscas, os números, o gráfico e o resto. */
export function CartaoMonitorado({
  id,
  titulo,
  subtitulo,
  menu,
  ficha,
  semBuscas,
  children,
}: Readonly<CartaoMonitoradoProps>) {
  return (
    <Box id={id} sx={{ scrollMarginTop: 80 }}>
      <SectionCard title={titulo} subtitle={subtitulo} action={menu}>
        <Stack spacing={2.5}>
          {ficha}
          {semBuscas === null ? children : <EmptyState message={semBuscas} compact />}
        </Stack>
      </SectionCard>
    </Box>
  );
}

export interface ItemPausado {
  id: string | number;
  nome: string;
  detalhe: string;
  menu: ReactNode;
}

/** Itens pausados: só o nome, um resumo e o menu para retomar ou excluir. */
export function ListaDePausados({ titulo, itens }: Readonly<{ titulo: string; itens: ItemPausado[] }>) {
  if (itens.length === 0) return null;
  return (
    <SectionCard title={titulo} subtitle="O robô não busca, mas o histórico fica guardado">
      <Stack spacing={1}>
        {itens.map((i) => (
          <Stack key={i.id} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Stack direction="row" spacing={1} sx={{ flex: 1, minWidth: 0, flexWrap: 'wrap', alignItems: 'baseline' }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {i.nome}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {i.detalhe}
              </Typography>
            </Stack>
            {i.menu}
          </Stack>
        ))}
      </Stack>
    </SectionCard>
  );
}
