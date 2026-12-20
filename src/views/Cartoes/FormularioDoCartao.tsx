import { useState } from 'react';
import { Stack, TextField } from '@mui/material';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { AcoesDoDialogo } from '../../components/ui/AcoesDoDialogo';
import { cartoesService } from '../../services/cartoes';
import type { Cartao } from '../../types/cartoes';
import { diaDoVencimento, mensagemDoSalvo, podeSalvar } from './cartoes';
import { mensagemDoErro } from '../../utils/erros';

export function FormularioDoCartao({
  cartao,
  onFechar,
  onSalvo,
}: Readonly<{ cartao: Cartao | null; onFechar: () => void; onSalvo: (mensagem: string) => void }>) {
  const [nome, setNome] = useState(cartao?.nome ?? '');
  const [dia, setDia] = useState(cartao?.diaVencimento ? String(cartao.diaVencimento) : '');
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const { dia: diaNumero, valido: diaValido } = diaDoVencimento(dia);
  const pode = podeSalvar({ nome, diaValido, ocupado });

  async function salvar() {
    setOcupado(true);
    setErro(null);
    try {
      const dados = { nome: nome.trim(), diaVencimento: diaNumero };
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
        label="Dia de vencimento da fatura"
        type="number"
        value={dia}
        onChange={(e) => setDia(e.target.value)}
        error={!diaValido}
        helperText={
          diaValido ? 'A fatura entra na agenda de cada pessoa nesse dia. Vazio: fica fora da agenda' : 'De 1 a 31'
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
