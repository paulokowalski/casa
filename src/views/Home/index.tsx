import { useState } from 'react';
import { Box, Button, useMediaQuery, useTheme } from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import { useAuth } from '../../contexts/AuthContext';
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
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={atualizar}>
            Atualizar
          </Button>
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
    </CorpoDaTela>
  );
}
