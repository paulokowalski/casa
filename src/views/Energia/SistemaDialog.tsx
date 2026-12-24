import { useEffect, useRef, useState } from 'react';
import { Stack, TextField } from '@mui/material';
import { Modal } from '../../components/ui/Modal';
import { AcoesDoDialogo } from '../../components/ui/AcoesDoDialogo';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { geracaoSolarService } from '../../services/geracaoSolar';
import { todayISO } from '../../utils/format';
import { custoDigitado, custoDoCampo, custoNoCampo } from './retorno';

const INSTALACAO_MAIS_ANTIGA = '2000-01-01';
const DATA_INCOMPLETA = 'Complete a data da instalação ou deixe o campo vazio';

interface SistemaDialogProps {
  aoFechar: () => void;
  aoSalvar: () => void;
}

export function SistemaDialog({ aoFechar, aoSalvar }: Readonly<SistemaDialogProps>) {
  const [custo, setCusto] = useState('');
  const [data, setData] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [carregado, setCarregado] = useState(false);
  const campoDaData = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let ativo = true;
    geracaoSolarService
      .sistema()
      .then((s) => {
        if (!ativo) return;
        setCusto(custoNoCampo(s.custo));
        setData(s.instaladoEm ?? '');
        setCarregado(true);
      })
      .catch((e: Error) => ativo && setErro(e.message));
    return () => {
      ativo = false;
    };
  }, []);

  const salvar = () => {
    if (campoDaData.current?.validity.badInput) {
      setErro(DATA_INCOMPLETA);
      return;
    }
    setOcupado(true);
    setErro(null);
    geracaoSolarService
      .salvarSistema({ custo: custoDoCampo(custo), instaladoEm: data || null })
      .then(aoSalvar)
      .catch((e: Error) => setErro(e.message))
      .finally(() => setOcupado(false));
  };

  return (
    <Modal
      open
      onClose={aoFechar}
      title="Custo do sistema solar"
      maxWidth="xs"
      actions={
        <AcoesDoDialogo onCancelar={aoFechar} onClick={salvar} ocupado={ocupado} disabled={!carregado}>
          Salvar
        </AcoesDoDialogo>
      }
    >
      <Stack spacing={2}>
        {erro && <AvisoErro mensagem={erro} />}
        <TextField
          label="Quanto custou (R$)"
          value={custo}
          disabled={!carregado}
          onChange={(e) => setCusto(custoDigitado(e.target.value))}
          helperText="Deixe vazio para apagar"
          slotProps={{ htmlInput: { inputMode: 'decimal' } }}
        />
        <TextField
          label="Data da instalação"
          type="date"
          inputRef={campoDaData}
          value={data}
          disabled={!carregado}
          onChange={(e) => setData(e.target.value)}
          helperText="Sem data, a conta começa no primeiro mês com geração"
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: INSTALACAO_MAIS_ANTIGA, max: todayISO() } }}
        />
      </Stack>
    </Modal>
  );
}
