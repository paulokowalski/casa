import { useState } from 'react';
import { Alert } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { PageHeader } from '../../components/ui/PageHeader';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Destaques, type Destaque } from '../../components/ui/Destaques';
import { FloatingAction } from '../../components/ui/FloatingAction';
import type { AcaoPrincipal } from '../../components/ui/acaoPrincipal';
import { ListaDeMonitorados, ListaDePausados } from '../../components/monitoramento/Monitorados';
import { PeriodoEAtualizar } from '../../components/monitoramento/PeriodoEAtualizar';
import { useCartaoPedido } from '../../components/monitoramento/useCartaoPedido';
import { usePainelDoRobo } from '../../components/monitoramento/usePainelDoRobo';
import { useToast } from '../../contexts/ToastContext';
import { precosService } from '../../services/precos';
import type { ProdutoMonitorado } from '../../types/precos';
import { destaqueProduto, detalheDoPausado, idDoCartao } from './apoio';
import { avisoDoRobo, mensagemDaPausa, mensagemDoSalvo, subtituloDosPrecos } from './telaDePrecos';
import { AnuncioErrado } from './AnuncioErrado';
import { AlertasDePrecos } from './AlertasDePrecos';
import { CartaoProduto, MenuProduto, type AcoesProduto } from './CartaoProduto';
import { Comprados } from './Comprados';
import { dadosDaCompra, dadosDaOferta } from './compraDeProduto';
import { DialogoDaCompra, type AlvoDaCompra } from './DialogoDaCompra';
import { FormProduto } from './FormProduto';
import { CorpoDaTela } from '../../components/ui/Coluna';
import { mensagemDoErro } from '../../utils/erros';
import { dateToISO } from '../../utils/format';

const buscarPainel = (dias: number) => precosService.painel(dias);
const buscarCompras = () => precosService.listarCompras();

export function PrecosView() {
  const { dados, carregando, erro, periodo, setPeriodo, ler: lerPrecos } = usePainelDoRobo(buscarPainel);
  const { dados: compras, erro: erroDasCompras, ler: lerCompras } = usePainelDoRobo(buscarCompras);
  const ler = () => {
    lerPrecos();
    lerCompras();
  };

  const ativos = dados?.produtos.filter((p) => p.ativo) ?? [];
  const pausados = dados?.produtos.filter((p) => !p.ativo) ?? [];

  const [form, setForm] = useState<{ aberto: boolean; produto: ProdutoMonitorado | null }>({
    aberto: false,
    produto: null,
  });
  const [excluir, setExcluir] = useState<ProdutoMonitorado | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [erroExcluir, setErroExcluir] = useState<string | null>(null);
  const [errado, setErrado] = useState<{ produto: ProdutoMonitorado; titulo: string } | null>(null);
  const [compra, setCompra] = useState<{ aberto: boolean; alvo: AlvoDaCompra; abertura: number } | null>(null);
  const abrirCompra = (alvo: AlvoDaCompra) =>
    setCompra((c) => ({ aberto: true, alvo, abertura: (c?.abertura ?? 0) + 1 }));
  const { notify } = useToast();

  useCartaoPedido('produto', dados !== null, idDoCartao);

  const salvo = (msg: string) => {
    notify(msg);
    ler();
  };

  const pausar = (p: ProdutoMonitorado) => {
    precosService
      .definirAtivo(p.id, !p.ativo)
      .then(() => salvo(mensagemDaPausa(p)))
      .catch((e: unknown) => notify(mensagemDoErro(e), 'error'));
  };

  const confirmarExclusao = () => {
    if (!excluir) return;
    setExcluindo(true);
    setErroExcluir(null);
    precosService
      .remover(excluir.id)
      .then(() => {
        salvo(`"${excluir.nome}" excluído com o histórico.`);
        setExcluir(null);
      })
      .catch((e: unknown) => setErroExcluir(mensagemDoErro(e)))
      .finally(() => setExcluindo(false));
  };

  const acoes: AcoesProduto = {
    onEditar: (p) => setForm({ aberto: true, produto: p }),
    onPausar: pausar,
    onExcluir: (p) => {
      setErroExcluir(null);
      setExcluir(p);
    },
    onAnuncioErrado: (produto, titulo) => setErrado({ produto, titulo }),
    onComprei: (produto, oferta) =>
      abrirCompra({ produto, dados: dadosDaOferta(produto, oferta, dateToISO(new Date())) }),
  };

  const novo = () => setForm({ aberto: true, produto: null });

  const subtitulo = subtituloDosPrecos(dados);
  const aviso = avisoDoRobo(dados);

  const principal: AcaoPrincipal = { label: 'Novo produto', icon: <AddIcon />, onClick: novo };

  return (
    <CorpoDaTela>
      <PageHeader
        principal={principal}
        section="Família"
        title="Preços"
        subtitle={subtitulo}
        actions={<PeriodoEAtualizar periodo={periodo} onPeriodo={setPeriodo} onAtualizar={ler} />}
      />

      {erro && <AvisoErro mensagem={erro} tentar={lerPrecos} />}
      <Destaques itens={ativos.map(destaqueProduto).filter((d): d is Destaque => d !== null)} />
      {aviso && <Alert severity="warning">{aviso}</Alert>}

      <ListaDeMonitorados
        carregando={carregando && !dados}
        vazio={Boolean(dados) && ativos.length === 0}
        mensagemVazio="Nenhum produto sendo monitorado."
        rotuloNovo="Novo produto"
        onNovo={novo}
      >
        {ativos.map((p) => (
          <CartaoProduto
            key={p.id}
            produto={p}
            porDia={dados?.agrupamento === 'dia'}
            minimoDaMedia={dados?.minimoDaMedia ?? 0}
            {...acoes}
          />
        ))}
      </ListaDeMonitorados>

      {erroDasCompras && <AvisoErro mensagem={erroDasCompras} tentar={lerCompras} />}
      <Comprados
        compras={compras ?? []}
        onEditar={(c) => abrirCompra({ compra: c, dados: dadosDaCompra(c) })}
        onDesfeita={() => salvo('Compra desfeita.')}
      />

      <AlertasDePrecos alertas={dados?.alertas ?? []} />

      <ListaDePausados
        titulo="Produtos pausados"
        itens={pausados.map((p) => ({
          id: p.id,
          nome: p.nome,
          detalhe: detalheDoPausado(p),
          menu: <MenuProduto produto={p} {...acoes} />,
        }))}
      />

      <FormProduto
        open={form.aberto}
        produto={form.produto}
        onClose={() => setForm({ aberto: false, produto: null })}
        onSalvo={() => salvo(mensagemDoSalvo(form.produto))}
      />

      {errado && <AnuncioErrado {...errado} onClose={() => setErrado(null)} onProibida={salvo} />}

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
        open={excluir !== null}
        title="Excluir produto"
        description={
          <>
            O robô para de buscar <b>{excluir?.nome}</b> e o histórico de preços e alertas é apagado. Para só parar por
            um tempo, use <i>Pausar</i>. As compras registradas continuam na lista.
          </>
        }
        confirmLabel="Excluir"
        destructive
        loading={excluindo}
        error={erroExcluir}
        onConfirm={confirmarExclusao}
        onClose={() => setExcluir(null)}
      />
      <FloatingAction {...principal} />
    </CorpoDaTela>
  );
}
