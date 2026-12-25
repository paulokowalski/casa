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
import { FormProduto } from './FormProduto';
import { CorpoDaTela } from '../../components/ui/Coluna';
import { mensagemDoErro } from '../../utils/erros';

const buscarPainel = (dias: number) => precosService.painel(dias);

export function PrecosView() {
  const { dados, carregando, erro, periodo, setPeriodo, ler } = usePainelDoRobo(buscarPainel);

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

      {erro && <AvisoErro mensagem={erro} tentar={ler} />}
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

      <ConfirmDialog
        open={excluir !== null}
        title="Excluir produto"
        description={
          <>
            O robô para de buscar <b>{excluir?.nome}</b> e o histórico de preços e alertas é apagado. Para só parar por
            um tempo, use <i>Pausar</i>.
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
