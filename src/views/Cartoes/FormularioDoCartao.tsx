import { useState } from 'react';
import { Stack, TextField } from '@mui/material';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { AcoesDoDialogo } from '../../components/ui/AcoesDoDialogo';
import { cartoesService } from '../../services/cartoes';
import type { Cartao } from '../../types/cartoes';
import { ajudaDoFechamento, diaDoCartao, mensagemDoSalvo, podeSalvar } from './cartoes';
import { mensagemDoErro } from '../../utils/erros';

export function FormularioDoCartao({
  cartao,
  onFechar,
  onSalvo,
}: Readonly<{ cartao: Cartao | null; onFechar: () => void; onSalvo: (mensagem: string) => void }>) {
  const [nome, setNome] = useState(cartao?.nome ?? '');
  const [textoDoFechamento, setTextoDoFechamento] = useState(String(cartao?.diaFechamento ?? ''));
  const [textoDoVencimento, setTextoDoVencimento] = useState(String(cartao?.diaVencimento ?? ''));
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const fechamento = diaDoCartao(textoDoFechamento);
  const vencimento = diaDoCartao(textoDoVencimento);
  const pode = podeSalvar({ nome, diasValidos: fechamento.valido && vencimento.valido, ocupado });

  async function salvar() {
    setOcupado(true);
    setErro(null);
    try {
      const dados = { nome: nome.trim(), diaFechamento: fechamento.dia, diaVencimento: vencimento.dia };
      if (cartao) await cartoesService.atualizar(cartao.id, dados);
      else await cartoesService.criar(dados);
      onSalvo(mensagemDoSalvo(cartao !== null));
    } catch (e) {
      setErro(mensagemDoErro(e, 'Não foi possível salvar o cartão.'));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <Stack spacing={2} sx={{ pt: 0.5 }}>
      <TextField
        label="Nome do cartão"
        placeholder="NUBANK, INTER..."
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        required
        autoFocus
        slotProps={{ htmlInput: { maxLength: 60 } }}
      />
      <TextField
        label="Dia de fechamento da fatura"
        type="number"
        value={textoDoFechamento}
        onChange={(e) => setTextoDoFechamento(e.target.value)}
        error={!fechamento.valido}
        helperText={ajudaDoFechamento(fechamento, vencimento.dia)}
        slotProps={{ htmlInput: { min: 1, max: 31 } }}
      />
      <TextField
        label="Dia de vencimento da fatura"
        type="number"
        value={textoDoVencimento}
        onChange={(e) => setTextoDoVencimento(e.target.value)}
        error={!vencimento.valido}
        helperText={
          vencimento.valido
            ? 'A fatura entra na agenda de cada pessoa nesse dia. Vazio: fica fora da agenda'
            : 'De 1 a 31'
        }
        slotProps={{ htmlInput: { min: 1, max: 31 } }}
      />
      {erro && <AvisoErro mensagem={erro} />}
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
        <AcoesDoDialogo onCancelar={onFechar} onClick={salvar} disabled={!pode} ocupado={ocupado}>
          {cartao ? 'Salvar' : 'Cadastrar'}
        </AcoesDoDialogo>
      </Stack>
    </Stack>
  );
}
