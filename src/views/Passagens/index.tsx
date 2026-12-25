import { useEffect, useState } from 'react';
import { Alert, Checkbox, FormControlLabel } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { PageHeader } from '../../components/ui/PageHeader';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Destaques, type Destaque } from '../../components/ui/Destaques';
import { FloatingAction } from '../../components/ui/FloatingAction';
import type { AcaoPrincipal } from '../../components/ui/acaoPrincipal';
import { ListaDeMonitorados, ListaDePausados } from '../../components/monitoramento/Monitorados';
import { PeriodoEAtualizar } from '../../components/monitoramento/PeriodoEAtualizar';
import { usePainelDoRobo } from '../../components/monitoramento/usePainelDoRobo';
import { useToast } from '../../contexts/ToastContext';
import { passagensService } from '../../services/passagens';
import type { RotaPassagem } from '../../types/passagens';
import { estaMonitorada, mensagemSemPrecoNovo, seriesDaRota } from '../../lib/passagens';
import { useParametrosDaUrl } from '../../hooks/useParametrosDaUrl';
import { destaqueRota, idDoCartao } from './apoio';
import {
  detalheDaPausada,
  mensagemDaPausa,
  mensagemDaRemocao,
  mensagemDoSalvo,
  subtituloDasPassagens,
} from './telaDePassagens';
import { AlertasDePassagens } from './AlertasDePassagens';
import { Compradas } from './Compradas';
import { dadosDaCompra, dadosDaRota, dadosDoTrecho } from './compraDePassagem';
import { DialogoDaCompra, type AlvoDaCompra } from './DialogoDaCompra';
import { CartaoRota, MenuRota, type AcoesRota } from './CartaoRota';
import { FormRota } from './FormRota';
import { CorpoDaTela } from '../../components/ui/Coluna';
import { mensagemDoErro } from '../../utils/erros';

const buscarPassagens = (dias: number) => passagensService.listar(dias);
const buscarCompras = () => passagensService.listarCompras();

export function PassagensView() {
  const { dados, carregando, erro, periodo, setPeriodo, ler: lerPrecos } = usePainelDoRobo(buscarPassagens);
  const { dados: compras, erro: erroDasCompras, ler: lerCompras } = usePainelDoRobo(buscarCompras);
  const ler = () => {
    lerPrecos();
    lerCompras();
  };

  const ativas = dados?.rotas.filter(estaMonitorada) ?? [];
  const vencidas = dados?.rotas.filter((r) => r.vencida) ?? [];
  const desligadas = dados?.rotas.filter((r) => !r.ativa && !r.vencida) ?? [];
  const seriesDa = (r: RotaPassagem) => seriesDaRota(dados?.historico, r);

  const [params, trocarParametros] = useParametrosDaUrl();
  const rotaPedida = params.get('rota');
  const carregou = dados !== null;
  useEffect(() => {
    if (!rotaPedida || !carregou) return;
    document.getElementById(idDoCartao(rotaPedida))?.scrollIntoView({ block: 'start' });
    trocarParametros((atuais) => {
      atuais.delete('rota');
      return atuais;
    });
  }, [rotaPedida, carregou, trocarParametros]);

  const [form, setForm] = useState<{ aberto: boolean; rota: RotaPassagem | null; abertura: number }>({
    aberto: false,
    rota: null,
    abertura: 0,
  });
  const abrirForm = (rota: RotaPassagem | null) => setForm((f) => ({ aberto: true, rota, abertura: f.abertura + 1 }));
  const [remover, setRemover] = useState<RotaPassagem | null>(null);
  const [apagarHistorico, setApagarHistorico] = useState(false);
  const [removendo, setRemovendo] = useState(false);
  const [erroRemover, setErroRemover] = useState<string | null>(null);
  const [compra, setCompra] = useState<{ aberto: boolean; alvo: AlvoDaCompra; abertura: number } | null>(null);
  const abrirCompra = (alvo: AlvoDaCompra) =>
    setCompra((c) => ({ aberto: true, alvo, abertura: (c?.abertura ?? 0) + 1 }));
  const { notify } = useToast();
  const novaRota = () => abrirForm(null);

  const salvo = (msg: string, gravidade: 'success' | 'warning' = 'success') => {
    notify(msg, gravidade);
    ler();
  };

  const pausar = (r: RotaPassagem) => {
    passagensService
      .definirAtiva(r.id, !r.ativa)
      .then(() => salvo(mensagemDaPausa(r)))
      .catch((e: unknown) => notify(mensagemDoErro(e), 'error'));
  };

  const confirmarRemocao = () => {
    if (!remover) return;
    setRemovendo(true);
    setErroRemover(null);
    passagensService
      .removerRota(remover.id, apagarHistorico)
      .then(() => {
        salvo(mensagemDaRemocao(remover.nome, apagarHistorico));
        setRemover(null);
      })
      .catch((e: unknown) => setErroRemover(mensagemDoErro(e)))
      .finally(() => setRemovendo(false));
  };

  const acoes: AcoesRota = {
    onEditar: abrirForm,
    onPausar: pausar,
    onRemover: (r) => {
      setApagarHistorico(false);
      setErroRemover(null);
      setRemover(r);
    },
    onComprei: (rota, trecho) =>
      abrirCompra({ rota, dados: trecho ? dadosDoTrecho(trecho) : dadosDaRota(rota, seriesDa(rota)) }),
  };

  const semBusca = (r: RotaPassagem) => ({
    id: r.id,
    nome: r.nome,
    detalhe: detalheDaPausada(r),
    menu: <MenuRota rota={r} {...acoes} />,
  });

  const subtitulo = subtituloDasPassagens(dados);

  const principal: AcaoPrincipal = { label: 'Nova rota', icon: <AddIcon />, onClick: novaRota };

  return (
    <CorpoDaTela>
      <PageHeader
        principal={principal}
        section="Família"
        title="Passagens"
        subtitle={subtitulo}
        actions={<PeriodoEAtualizar periodo={periodo} onPeriodo={setPeriodo} onAtualizar={ler} />}
      />

      {erro && <AvisoErro mensagem={erro} tentar={lerPrecos} />}
      <Destaques itens={ativas.map((r) => destaqueRota(r, seriesDa(r))).filter((d): d is Destaque => d !== null)} />
      {dados?.desatualizado && (
        <Alert severity="warning">
          O robô de passagens não grava há mais de duas rodadas. Confira o container robo-passagens.
        </Alert>
      )}
      {dados?.semPrecoDesde && <Alert severity="warning">{mensagemSemPrecoNovo(dados.semPrecoDesde)}</Alert>}

      <ListaDeMonitorados
        carregando={carregando && !dados}
        vazio={Boolean(dados) && ativas.length === 0}
        mensagemVazio="Nenhuma rota sendo monitorada."
        rotuloNovo="Nova rota"
        onNovo={novaRota}
      >
        {ativas.map((r) => (
          <CartaoRota
            key={r.id}
            rota={r}
            series={seriesDa(r)}
            porDia={dados?.agrupamento === 'dia'}
            minimoDaMedia={dados?.minimoDaMedia ?? 0}
            {...acoes}
          />
        ))}
      </ListaDeMonitorados>

      {erroDasCompras && <AvisoErro mensagem={erroDasCompras} tentar={lerCompras} />}
      <Compradas
        compras={compras ?? []}
        onEditar={(c) => abrirCompra({ compra: c, dados: dadosDaCompra(c) })}
        onDesfeita={() => salvo('Compra desfeita.')}
      />

      <AlertasDePassagens alertas={dados?.alertas ?? []} />

      <ListaDePausados titulo="Rotas com as datas vencidas" itens={vencidas.map(semBusca)} />
      <ListaDePausados titulo="Rotas pausadas" itens={desligadas.map(semBusca)} />

      <FormRota
        key={form.abertura}
        open={form.aberto}
        rota={form.rota}
        robo={dados}
        onClose={() => setForm((f) => ({ ...f, aberto: false }))}
        onSalvo={() => salvo(mensagemDoSalvo(form.rota))}
      />

      {compra && (
        <DialogoDaCompra
          key={compra.abertura}
          open={compra.aberto}
          alvo={compra.alvo}
          onClose={() => setCompra({ ...compra, aberto: false })}
          onGravada={salvo}
        />
      )}

      <ConfirmDialog
        open={remover !== null}
        title="Remover rota"
        description={
          <>
            O robô para de buscar <b>{remover?.nome}</b>. Para só parar por um tempo, use <i>Pausar</i>.
          </>
        }
        confirmLabel="Remover"
        destructive
        loading={removendo}
        error={erroRemover}
        onConfirm={confirmarRemocao}
        onClose={() => setRemover(null)}
      >
        <FormControlLabel
          sx={{ mt: 1.5 }}
          control={<Checkbox checked={apagarHistorico} onChange={(e) => setApagarHistorico(e.target.checked)} />}
          label="Apagar também o histórico de preços desta rota"
        />
      </ConfirmDialog>
      <FloatingAction {...principal} />
    </CorpoDaTela>
  );
}
