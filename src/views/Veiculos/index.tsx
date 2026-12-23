import { useCallback, useEffect, useState } from 'react';
import { Button } from '@mui/material';
import { Carregando } from '../../components/ui/Carregando';
import { AvisoErro } from '../../components/ui/AvisoErro';
import AddIcon from '@mui/icons-material/Add';
import { PageHeader } from '../../components/ui/PageHeader';
import { SectionCard } from '../../components/ui/SectionCard';
import { EmptyState } from '../../components/ui/EmptyState';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { FloatingAction } from '../../components/ui/FloatingAction';
import type { AcaoPrincipal } from '../../components/ui/acaoPrincipal';
import { useAvisosDoSistema } from '../../contexts/AvisosContext';
import { useToast } from '../../contexts/ToastContext';
import { veiculosService } from '../../services/veiculos';
import type { Veiculo } from '../../types/veiculos';
import { FormVeiculo } from './FormVeiculo';
import { CorpoDaTela } from '../../components/ui/Coluna';
import { CartaoVeiculo } from './CartaoVeiculo';
import { mensagemDoSalvo } from './textosDoVeiculo';
import { mensagemDoErro } from '../../utils/erros';

export function VeiculosView() {
  const [veiculos, setVeiculos] = useState<Veiculo[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const { notify } = useToast();
  const { recarregar: recarregarAvisos } = useAvisosDoSistema();
  const [form, setForm] = useState<{ aberto: boolean; veiculo: Veiculo | null }>({ aberto: false, veiculo: null });
  const [excluir, setExcluir] = useState<Veiculo | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [erroExcluir, setErroExcluir] = useState<string | null>(null);

  const ler = useCallback(() => {
    veiculosService
      .listar()
      .then((v) => {
        setVeiculos(v);
        setErro(null);
      })
      .catch((e: unknown) => setErro(mensagemDoErro(e)));
  }, []);

  useEffect(() => {
    ler();
  }, [ler]);

  const carroMudou = (mensagem: string) => {
    notify(mensagem);
    ler();
    recarregarAvisos();
  };

  const novo = () => setForm({ aberto: true, veiculo: null });

  const confirmarExclusao = () => {
    if (!excluir) return;
    setExcluindo(true);
    setErroExcluir(null);
    veiculosService
      .remover(excluir.id)
      .then(() => {
        setExcluir(null);
        carroMudou(`"${excluir.apelido}" excluído. O histórico de valores fica guardado.`);
      })
      .catch((e: unknown) => setErroExcluir(mensagemDoErro(e)))
      .finally(() => setExcluindo(false));
  };

  const principal: AcaoPrincipal = { label: 'Novo carro', icon: <AddIcon />, onClick: novo };

  return (
    <CorpoDaTela>
      <PageHeader
        principal={principal}
        title="Carros"
        subtitle="Valor na tabela FIPE e ficha técnica dos carros da casa"
      />
      {erro && <AvisoErro mensagem={erro} tentar={ler} />}
      {veiculos === null && !erro ? (
        <Carregando linhas={4} />
      ) : veiculos && veiculos.length === 0 ? (
        <SectionCard>
          <EmptyState
            message="Nenhum carro cadastrado."
            action={
              <Button variant="contained" startIcon={<AddIcon />} onClick={novo}>
                Novo carro
              </Button>
            }
          />
        </SectionCard>
      ) : (
        veiculos?.map((v) => (
          <CartaoVeiculo
            key={v.id}
            veiculo={v}
            onEditar={(x) => setForm({ aberto: true, veiculo: x })}
            onExcluir={(x) => {
              setErroExcluir(null);
              setExcluir(x);
            }}
            aoMudar={carroMudou}
          />
        ))
      )}
      <FormVeiculo
        open={form.aberto}
        veiculo={form.veiculo}
        onClose={() => setForm({ aberto: false, veiculo: null })}
        onSalvo={(v) => carroMudou(mensagemDoSalvo(v.apelido, form.veiculo !== null))}
      />
      <ConfirmDialog
        open={!!excluir}
        title="Excluir carro"
        description={`Parar de monitorar "${excluir?.apelido ?? ''}"? Os cuidados e a quilometragem dele são apagados; o histórico de valores da FIPE fica guardado.`}
        confirmLabel="Excluir"
        destructive
        loading={excluindo}
        error={erroExcluir}
        onConfirm={confirmarExclusao}
        onClose={() => setExcluir(null)}
      />
      <FloatingAction {...principal} />
    </CorpoDaTela>
  );
}
