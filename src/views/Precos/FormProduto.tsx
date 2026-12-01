import { useEffect, useState } from 'react';
import { Alert, Box, Button, CircularProgress, FormControlLabel, Switch, TextField } from '@mui/material';
import { Modal } from '../../components/ui/Modal';
import { precosService } from '../../services/precos';
import type { ProdutoInput, ProdutoMonitorado } from '../../types/precos';
import { inteiro, reais } from '../Passagens/FormRota';

interface Form {
  nome: string;
  ativo: boolean;
  termoBusca: string;
  deveConter: string;
  naoConter: string;
  precoAlvo: string;
  precoMinimo: string;
  quedaPct: string;
}

const VAZIO: Form = {
  nome: '',
  ativo: true,
  termoBusca: '',
  deveConter: '',
  naoConter: '',
  precoAlvo: '',
  precoMinimo: '',
  quedaPct: '10',
};

const emReais = (v: number | null) =>
  v === null ? '' : v.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

function doProduto(p: ProdutoMonitorado): Form {
  return {
    nome: p.nome,
    ativo: p.ativo,
    termoBusca: p.termoBusca,
    deveConter: p.deveConter.join(', '),
    naoConter: p.naoConter.join(', '),
    precoAlvo: emReais(p.precoAlvo),
    precoMinimo: emReais(p.precoMinimo),
    quedaPct: String(p.quedaPct),
  };
}

/** "iphone 17 pro max, 256gb" -> ["iphone 17 pro max", "256gb"] */
const termos = (t: string) =>
  t
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);

type Erros = Partial<Record<keyof Form, string>>;

function errosDoForm(f: Form): Erros {
  const e: Erros = {};
  const alvo = reais(f.precoAlvo);
  const minimo = reais(f.precoMinimo);
  if (alvo !== null && !(alvo > 0)) e.precoAlvo = 'Valor inválido. Ex.: 8.999,90';
  if (minimo !== null && !(minimo > 0)) e.precoMinimo = 'Valor inválido. Ex.: 5.000';
  else if (minimo !== null && alvo !== null && alvo > 0 && minimo >= alvo)
    e.precoMinimo = 'Precisa ser menor que o alvo';
  const queda = inteiro(f.quedaPct);
  if (queda !== null && (Number.isNaN(queda) || queda < 1 || queda > 90)) e.quedaPct = 'Número inteiro de 1 a 90';
  return e;
}

function paraInput(f: Form): ProdutoInput {
  return {
    nome: f.nome.trim(),
    ativo: f.ativo,
    termoBusca: f.termoBusca.trim(),
    deveConter: termos(f.deveConter),
    naoConter: termos(f.naoConter),
    precoAlvo: reais(f.precoAlvo),
    precoMinimo: reais(f.precoMinimo),
    quedaPct: inteiro(f.quedaPct) ?? 10,
  };
}

interface FormProdutoProps {
  open: boolean;
  /** Produto a editar; sem ele, cadastra um novo. */
  produto: ProdutoMonitorado | null;
  onClose: () => void;
  onSalvo: () => void;
}

export function FormProduto({ open, produto, onClose, onSalvo }: Readonly<FormProdutoProps>) {
  const [f, setF] = useState<Form>(VAZIO);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setF(produto ? doProduto(produto) : VAZIO);
      setErro(null);
    }
  }, [open, produto]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((atual) => ({ ...atual, [k]: v }));

  const erros = errosDoForm(f);
  const invalido = Object.keys(erros).length > 0 || !f.nome.trim() || !f.termoBusca.trim();

  const salvar = () => {
    if (invalido) return;
    setSalvando(true);
    setErro(null);
    const dados = paraInput(f);
    const pedido = produto ? precosService.atualizar(produto.id, dados) : precosService.criar(dados);
    pedido
      .then(() => {
        onSalvo();
        onClose();
      })
      .catch((e: Error) => setErro(e.message))
      .finally(() => setSalvando(false));
  };

  const grade = { display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' } } as const;

  return (
    <Modal
      open={open}
      onClose={salvando ? () => undefined : onClose}
      title={produto ? 'Editar produto' : 'Novo produto'}
      maxWidth="md"
      actions={
        <>
          <Button variant="outlined" onClick={onClose} disabled={salvando}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            onClick={salvar}
            disabled={salvando || invalido}
            startIcon={salvando ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            {produto ? 'Salvar' : 'Cadastrar produto'}
          </Button>
        </>
      }
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
        <TextField
          label="Nome"
          value={f.nome}
          onChange={(e) => set('nome', e.target.value)}
          placeholder="Ex.: iPhone 17 Pro Max 256GB"
          required
          fullWidth
          autoFocus={!produto}
        />
        <TextField
          label="O que pesquisar"
          value={f.termoBusca}
          onChange={(e) => set('termoBusca', e.target.value)}
          placeholder="iphone 17 pro max"
          helperText="Termo buscado no Buscapé (várias lojas), na KaBuM! e na Eneba (jogos)"
          required
          fullWidth
        />
        <TextField
          label="Palavras obrigatórias"
          value={f.deveConter}
          onChange={(e) => set('deveConter', e.target.value)}
          placeholder="iphone 17 pro max, 256gb"
          helperText="Todas precisam estar no título do anúncio. Separe por vírgula; use | para um ou outro (gta vi|grand theft auto vi)"
          fullWidth
        />
        <TextField
          label="Palavras proibidas"
          value={f.naoConter}
          onChange={(e) => set('naoConter', e.target.value)}
          placeholder="ultimate, ps5"
          helperText="Descarta o anúncio se alguma estiver no título. Capa, película, usado, vitrine e outros acessórios já são descartados"
          fullWidth
        />
        <Box sx={grade}>
          <TextField
            label="Preço-alvo (R$)"
            value={f.precoAlvo}
            onChange={(e) => set('precoAlvo', e.target.value)}
            slotProps={{ htmlInput: { inputMode: 'decimal' } }}
            error={!!erros.precoAlvo}
            helperText={erros.precoAlvo ?? 'avisa quando chegar nele'}
          />
          <TextField
            label="Ignorar abaixo de (R$)"
            value={f.precoMinimo}
            onChange={(e) => set('precoMinimo', e.target.value)}
            slotProps={{ htmlInput: { inputMode: 'decimal' } }}
            error={!!erros.precoMinimo}
            helperText={erros.precoMinimo ?? 'acessório ou golpe'}
          />
          <TextField
            label="Queda p/ alerta (%)"
            value={f.quedaPct}
            onChange={(e) => set('quedaPct', e.target.value)}
            slotProps={{ htmlInput: { inputMode: 'numeric' } }}
            error={!!erros.quedaPct}
            helperText={erros.quedaPct ?? 'abaixo da média de 30 dias'}
          />
        </Box>
        <FormControlLabel
          control={<Switch checked={f.ativo} onChange={(e) => set('ativo', e.target.checked)} />}
          label={f.ativo ? 'Monitorando' : 'Pausado (o robô não busca)'}
        />
        {erro && <Alert severity="error">{erro}</Alert>}
      </Box>
    </Modal>
  );
}
