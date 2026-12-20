import { useState } from 'react';
import { mensagemDoErro } from '../../../utils/erros';

const ERRO_GENERICO = 'Não foi possível concluir a operação.';

export function useEnvioDaTransacao(onSucesso: (mensagem: string) => void, onClose: () => void) {
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function executar(acao: () => Promise<void>, mensagem: string) {
    setErro(null);
    setSalvando(true);
    try {
      await acao();
      onSucesso(mensagem);
      onClose();
    } catch (e) {
      setErro(mensagemDoErro(e, ERRO_GENERICO));
    } finally {
      setSalvando(false);
    }
  }

  return { salvando, erro, setErro, executar };
}
