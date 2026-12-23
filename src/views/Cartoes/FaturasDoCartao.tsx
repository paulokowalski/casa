import { useEffect, useMemo, useState } from 'react';
import { Box, Paper, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { Carregando } from '../../components/ui/Carregando';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { EmptyState } from '../../components/ui/EmptyState';
import { useAvisosDoSistema } from '../../contexts/AvisosContext';
import { useToast } from '../../contexts/ToastContext';
import { cartoesService } from '../../services/cartoes';
import type { Cartao, FaturaDoCartao, FaturaEmAberto } from '../../types/cartoes';
import { formatCurrency } from '../../utils/format';
import { nomeMes, somar, mesDaAbertura, mesAoEscolherAno } from './faturas/apoio';
import { Compras } from './faturas/Compras';
import { Estornos } from './faturas/Estornos';
import { Resumo } from './faturas/Resumo';
import { Barras } from './faturas/BarrasDasFaturas';
import { mensagemDoErro } from '../../utils/erros';

export function FaturasDoCartao({
  cartao,
  mostrada,
  onMarcada,
}: Readonly<{ cartao: Cartao; mostrada: FaturaEmAberto | null; onMarcada: () => void }>) {
  const [faturas, setFaturas] = useState<FaturaDoCartao[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [selecao, setSelecao] = useState<{ ano: number; mes: number } | null>(null);
  const [salvando, setSalvando] = useState(false);
  const { notify } = useToast();
  const { recarregarFinancas } = useAvisosDoSistema();

  useEffect(() => {
    let ativo = true;
    cartoesService
      .faturas(cartao.id)
      .then((lista) => {
        if (!ativo) return;
        setFaturas(lista);
        if (lista.length > 0) setSelecao(mesDaAbertura(lista, mostrada));
      })
      .catch((e: unknown) => ativo && setErro(mensagemDoErro(e)));
    return () => {
      ativo = false;
    };
  }, [cartao.id, mostrada, tentativa]);

  const anos = useMemo(() => [...new Set((faturas ?? []).map((f) => f.ano))].sort((a, b) => a - b), [faturas]);

  if (erro)
    return (
      <AvisoErro
        mensagem={erro}
        tentar={() => {
          setErro(null);
          setTentativa((t) => t + 1);
        }}
      />
    );
  if (!faturas) return <Carregando />;
  if (faturas.length === 0 || !selecao)
    return <EmptyState message="Nenhuma fatura ainda: este cartão não tem compras." />;

  const doAno = faturas.filter((f) => f.ano === selecao.ano);
  const fatura = doAno.find((f) => f.mes === selecao.mes);

  async function marcar(paga: boolean) {
    if (!selecao || salvando) return;
    const { ano, mes } = selecao;
    setSalvando(true);
    try {
      const s = await cartoesService.marcarFatura(cartao.id, ano, mes, paga);
      setFaturas((lista) =>
        (lista ?? []).map((f) =>
          f.ano === ano && f.mes === mes ? { ...f, paga: s.paga, dataPagamento: s.dataPagamento } : f,
        ),
      );
      recarregarFinancas();
      onMarcada();
      notify(
        s.paga ? `Fatura de ${nomeMes(mes)} marcada como paga.` : `Fatura de ${nomeMes(mes)} voltou a ficar em aberto.`,
      );
    } catch (e) {
      notify(mensagemDoErro(e, 'Não foi possível salvar a situação da fatura.'), 'error');
    } finally {
      setSalvando(false);
    }
  }

  function escolherAno(ano: number) {
    setSelecao({ ano, mes: mesAoEscolherAno(faturas ?? [], ano) });
  }

  return (
    <Stack spacing={3}>
      <Box
        sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) 280px' }, gap: { xs: 2, md: 3 } }}
      >
        <Resumo
          fatura={fatura}
          ano={selecao.ano}
          mes={selecao.mes}
          diaVencimento={cartao.diaVencimento}
          salvando={salvando}
          onMarcar={marcar}
        />
        <Estornos fatura={fatura} />
      </Box>

      <Paper variant="outlined" sx={{ borderRadius: '22px', border: 0, p: { xs: 2, md: 2.5 } }}>
        <Stack
          direction="row"
          spacing={2}
          sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}
        >
          <Box>
            <Typography variant="subtitle2" component="h3">
              Faturas de {selecao.ano}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {formatCurrency(somar(doAno))} no ano · clique num mês para ver a fatura · em verde, as já pagas
            </Typography>
          </Box>
          {anos.length > 1 && (
            <ToggleButtonGroup
              size="small"
              exclusive
              value={selecao.ano}
              onChange={(_e, ano: number | null) => ano !== null && escolherAno(ano)}
              aria-label="Ano"
            >
              {anos.map((a) => (
                <ToggleButton key={a} value={a} sx={{ px: 1.5 }}>
                  {a}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          )}
        </Stack>
        <Barras
          faturas={doAno}
          ano={selecao.ano}
          mes={selecao.mes}
          onEscolher={(mes) => setSelecao({ ano: selecao.ano, mes })}
        />
      </Paper>

      <Compras fatura={fatura} ano={selecao.ano} mes={selecao.mes} />
    </Stack>
  );
}
