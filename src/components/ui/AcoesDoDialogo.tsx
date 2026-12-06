import { Button } from '@mui/material';
import { BotaoComEspera, type BotaoComEsperaProps } from './BotaoComEspera';

interface AcoesDoDialogoProps extends BotaoComEsperaProps {
  onCancelar: () => void;
}

/** Par "Cancelar" + ação principal no rodapé de um diálogo ou formulário; os dois esperam juntos. */
export function AcoesDoDialogo({ onCancelar, ocupado = false, ...acao }: Readonly<AcoesDoDialogoProps>) {
  return (
    <>
      <Button variant="outlined" onClick={onCancelar} disabled={ocupado}>
        Cancelar
      </Button>
      <BotaoComEspera ocupado={ocupado} {...acao} />
    </>
  );
}
