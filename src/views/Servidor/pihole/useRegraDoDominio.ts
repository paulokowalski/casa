import { useState } from 'react';
import { useToast } from '../../../contexts/ToastContext';
import { piholeService } from '../../../services/pihole';
import type { TipoDominio } from '../../../types/pihole';
import { acaoDoDominio, type RegraDoDominio } from './dominiosDoPihole';
import { mensagemDoErro } from '../../../utils/erros';

export function useRegraDoDominio(aoAplicar: () => void) {
  const { notify } = useToast();
  const [regra, setRegra] = useState<RegraDoDominio | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const pedir = (dominio: string, tipo: TipoDominio) => {
    setErro(null);
    setRegra({ dominio, tipo });
  };

  const aplicar = () => {
    if (!regra) return;
    setSalvando(true);
    setErro(null);
    piholeService
      .adicionarDominio({ dominio: regra.dominio, tipo: regra.tipo, forma: 'EXATO' })
      .then(() => {
        notify(`${regra.dominio} ${acaoDoDominio(regra.tipo)}`, 'success');
        setRegra(null);
        aoAplicar();
      })
      .catch((e: unknown) => setErro(mensagemDoErro(e, 'Não foi possível salvar a regra')))
      .finally(() => setSalvando(false));
  };

  return { regra, pedir, aplicar, fechar: () => setRegra(null), salvando, erro };
}
