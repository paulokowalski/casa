import { useEffect, useState } from 'react';
import { Alert, Box, Button, FormControlLabel, Switch, TextField, Stack, Typography } from '@mui/material';
import { Modal } from '../../components/ui/Modal';
import { precosService } from '../../services/precos';
import type { ProdutoMonitorado } from '../../types/precos';
import { brl } from './apoio';
import { VAZIO, doProduto, emReais, errosDoForm, paraInput, sugestaoDeAlvo, type Form } from './formProduto';

import { AcoesDoDialogo } from '../../components/ui/AcoesDoDialogo';
import { mensagemDoErro } from '../../utils/erros';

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
  const sugestao = sugestaoDeAlvo(produto, f);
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
      .catch((e: unknown) => setErro(mensagemDoErro(e)))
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
        <AcoesDoDialogo onCancelar={onClose} onClick={salvar} disabled={invalido} ocupado={salvando}>
          {produto ? 'Salvar' : 'Cadastrar produto'}
        </AcoesDoDialogo>
      }
    >
      <Stack spacing={2.5}>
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
          helperText="Termo buscado no Buscapé (várias lojas), na KaBuM!, na Eneba (jogos) e no Inter Shop"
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
          <Stack sx={{ alignItems: 'flex-start' }}>
            <TextField
              label="Preço-alvo (R$)"
              value={f.precoAlvo}
              onChange={(e) => set('precoAlvo', e.target.value)}
              slotProps={{ htmlInput: { inputMode: 'decimal' } }}
              error={!!erros.precoAlvo}
              helperText={erros.precoAlvo ?? 'avisa quando chegar nele'}
              fullWidth
            />
            {sugestao && (
              <Typography variant="body2" sx={{ mt: 1 }}>
                Menor em 90 dias: {brl(sugestao.menor)}
                {sugestao.jaEhOAlvo && ', já é o alvo'}
              </Typography>
            )}
            {sugestao && !sugestao.jaEhOAlvo && (
              <Button
                size="small"
                onClick={() => set('precoAlvo', emReais(sugestao.menor))}
                sx={{ minHeight: 44, ml: -1, px: 1 }}
              >
                Usar como alvo
              </Button>
            )}
          </Stack>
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
      </Stack>
    </Modal>
  );
}
