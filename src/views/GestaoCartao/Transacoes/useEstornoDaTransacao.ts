import { useState } from 'react';
import { parseCurrency, todayISO } from '../../../utils/format';

export function useEstornoDaTransacao() {
  const [comEstorno, setComEstorno] = useState(false);
  const [valorEstorno, setValorEstorno] = useState('');
  const [dataEstorno, setDataEstorno] = useState(todayISO());
  const valorEstornoNum = Math.abs(parseCurrency(valorEstorno));
  return {
    comEstorno,
    setComEstorno,
    valorEstorno,
    setValorEstorno,
    valorEstornoNum,
    dataEstorno,
    setDataEstorno,
  };
}
