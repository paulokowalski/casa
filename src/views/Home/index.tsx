import { useState } from 'react';
import { Box, Button, Stack, useMediaQuery, useTheme } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RefreshIcon from '@mui/icons-material/Refresh';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import type { AcaoPrincipal } from '../../components/ui/acaoPrincipal';
import { BotaoPrincipal } from '../../components/ui/BotaoPrincipal';
import { FloatingAction } from '../../components/ui/FloatingAction';
import { comprasService } from '../../services/financas';
import { TransacaoModal } from '../GestaoCartao/Transacoes/TransacaoModal';
import { useNovaTransacao } from './useNovaTransacao';
import { MinhasFinancas } from './MinhasFinancas';
import { Saudacao } from './Saudacao';
import { useAvisosDoSistema } from '../../contexts/AvisosContext';
import { useAoVoltar } from '../../hooks/useAoVoltar';
import { PiholeRapido } from './PiholeRapido';
import { useDashboardData } from './useDashboardData';
import { CorpoDaTela } from '../../components/ui/Coluna';
import { SolarHoje } from './SolarHoje';
import { CambioHoje } from './Cambio';
import { Indicadores } from './Indicadores';
import { GeracaoNoAno } from './GeracaoNoAno';
import { ValorDoCarro } from './ValorDoCarro';
import { dataPorExtenso, primeiroNome } from './painel/numerosDoPainel';

const DUAS_COLUNAS = {
  display: 'grid',
  gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'repeat(2, minmax(0, 1fr))' },
  gap: { xs: 2, md: 2.5 },
} as const;

export function Home() {
  const { usuario, isAdmin } = useAuth();
  const d = useDashboardData(isAdmin);
  const theme = useTheme();
  const celular = useMediaQuery(theme.breakpoints.down('sm'));
  const [versao, setVersao] = useState(0);
  // os avisos e as finanças vêm da leitura dividida com o sino, que já se relê ao voltar para o app
  const { financas, avisos, carregando: carregandoAvisos, recarregar: recarregarAvisos } = useAvisosDoSistema();
  const { notify } = useToast();
  const novaTransacao = useNovaTransacao();
  const principal: AcaoPrincipal = { label: 'Nova transação', icon: <AddIcon />, onClick: novaTransacao.abrir };
  const aoCadastrar = (mensagem: string) => {
    notify(mensagem);
    recarregarAvisos();
  };
  const atualizar = () => {
    d.recarregar();
    setVersao((v) => v + 1);
    recarregarAvisos();
  };
  useAoVoltar(() => {
    d.recarregar();
    setVersao((v) => v + 1);
  });

  return (
    <CorpoDaTela>
      <Saudacao
        nome={primeiroNome(usuario?.nome)}
        data={dataPorExtenso(d.hoje)}
        avisos={avisos}
        carregando={carregandoAvisos}
        acoes={
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
            <Button variant="outlined" startIcon={<RefreshIcon />} onClick={atualizar}>
              Atualizar
            </Button>
            <BotaoPrincipal {...principal} />
          </Stack>
        }
      />

      {isAdmin && <SolarHoje d={d} celular={celular} aoTentar={atualizar} />}
      {isAdmin && <PiholeRapido versao={versao} />}
      <MinhasFinancas financas={financas} />

      {isAdmin && (
        <>
          <Indicadores d={d} />

          {/* no celular os números de cima já bastam; os gráficos ficam nas telas de cada assunto */}
          {!celular && (
            <>
              <Box sx={DUAS_COLUNAS}>
                <GeracaoNoAno d={d} celular={celular} />
                <ValorDoCarro fipe={d.fipe} status={d.fipeStatus} celular={celular} />
              </Box>

              <CambioHoje cambios={d.cambios} status={d.cambioStatus} />
            </>
          )}
        </>
      )}

      <TransacaoModal
        open={novaTransacao.aberta}
        parcela={null}
        categorias={novaTransacao.categorias}
        tiposLancamento={novaTransacao.tiposLancamento}
        onSalvar={comprasService.criar}
        onClose={novaTransacao.fechar}
        onSucesso={aoCadastrar}
      />
      <FloatingAction {...principal} />
    </CorpoDaTela>
  );
}
