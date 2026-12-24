import { useEffect, useMemo, useState } from 'react';
import { Button } from '@mui/material';
import SavingsOutlinedIcon from '@mui/icons-material/SavingsOutlined';
import PaidOutlinedIcon from '@mui/icons-material/PaidOutlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import { KpiCard } from '../../components/ui/KpiCard';
import { Grade } from '../../components/ui/Grade';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { useEnergia } from '../../contexts/EnergiaContext';
import { geracaoSolarService } from '../../services/geracaoSolar';
import type { RetornoSolar } from '../../types/geracaoSolar';
import { MONTHS_PT, formatCurrency } from '../../utils/format';
import {
  cartaoDoRetorno,
  previsaoNaTela,
  rodapeDaEconomiaDoMes,
  rodapeDesdeAInstalacao,
  textoDaTarifa,
} from './retorno';
import { SistemaDialog } from './SistemaDialog';

interface Resposta {
  chave: string;
  retorno: RetornoSolar | null;
  erro: string | null;
}

const reais = (valor: number | null | undefined) =>
  valor === null || valor === undefined ? '—' : formatCurrency(valor);

export function CartoesDoRetorno() {
  const { ano, mes, geracaoDiaria, loadingDiaria } = useEnergia();
  const [recarga, setRecarga] = useState(0);
  const [resposta, setResposta] = useState<Resposta | null>(null);
  const [editando, setEditando] = useState(false);
  const chave = `${ano}-${mes}-${recarga}`;

  useEffect(() => {
    let ativo = true;
    geracaoSolarService
      .retorno(ano, mes)
      .then((retorno) => ativo && setResposta({ chave, retorno, erro: null }))
      .catch((e: Error) => ativo && setResposta({ chave, retorno: null, erro: e.message }));
    return () => {
      ativo = false;
    };
  }, [ano, mes, chave]);

  const previsao = useMemo(
    () => (loadingDiaria ? null : previsaoNaTela(geracaoDiaria, ano, mes, new Date())),
    [geracaoDiaria, loadingDiaria, ano, mes],
  );
  const carregando = resposta?.chave !== chave;
  const r = carregando ? null : resposta.retorno;

  if (!carregando && resposta.erro) return <AvisoErro mensagem={resposta.erro} />;

  const retorno = r ? cartaoDoRetorno(r) : null;
  const salvou = () => {
    setEditando(false);
    setRecarga((n) => n + 1);
  };

  return (
    <>
      <Grade colunas={{ xs: 2, lg: 4 }} sx={{ gap: { xs: 1.5, md: 2.5 } }}>
        <KpiCard
          label={`Economia em ${MONTHS_PT[Number(mes) - 1]}`}
          tone="success"
          icon={<SavingsOutlinedIcon />}
          loading={carregando}
          value={reais(r?.economiaDoMes)}
          footer={r ? rodapeDaEconomiaDoMes(r, ano, mes, previsao, new Date()) : undefined}
        />
        <KpiCard
          label={`Economia em ${ano}`}
          tone="brand"
          icon={<PaidOutlinedIcon />}
          loading={carregando}
          value={reais(r?.economiaDoAno)}
          footer={r ? textoDaTarifa(r.tarifa) : undefined}
        />
        <KpiCard
          label="Desde a instalação"
          tone="violet"
          icon={<AccountBalanceWalletOutlinedIcon />}
          loading={carregando}
          value={reais(r?.economiaDesdeAInstalacao)}
          footer={r ? rodapeDesdeAInstalacao(r) : undefined}
        />
        <KpiCard
          label="Retorno"
          tone="warning"
          icon={<TrendingUpIcon />}
          loading={carregando}
          value={retorno?.valor ?? '—'}
          footer={
            r && (
              <>
                {r.custo !== null && <span>{retorno?.rodape}</span>}
                <Button size="small" onClick={() => setEditando(true)} sx={{ minHeight: 44, px: 1 }}>
                  {r.custo === null ? retorno?.rodape : 'Alterar o custo'}
                </Button>
              </>
            )
          }
        />
      </Grade>
      {editando && <SistemaDialog aoFechar={() => setEditando(false)} aoSalvar={salvou} />}
    </>
  );
}
