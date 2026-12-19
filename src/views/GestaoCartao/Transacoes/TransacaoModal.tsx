import { useState } from 'react';
import { FormularioDaTransacao, type TransacaoModalProps } from './FormularioDaTransacao';

export function TransacaoModal(props: Readonly<TransacaoModalProps>) {
  const { open, parcela, abaInicial } = props;
  const [abertura, setAbertura] = useState(0);
  const [visto, setVisto] = useState({ open, parcela, abaInicial });
  if (visto.open !== open || visto.parcela !== parcela || visto.abaInicial !== abaInicial) {
    setVisto({ open, parcela, abaInicial });
    if (open) setAbertura((n) => n + 1);
  }
  return <FormularioDaTransacao key={abertura} {...props} />;
}
