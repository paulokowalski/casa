import { useState } from 'react';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { useToast } from '../../../contexts/ToastContext';
import { crescimentoApi } from '../../../services/crescimento';
import { mensagemDoErro } from '../../../utils/erros';
import { RegistroDialog } from '../RegistroDialog';
import { textoDaConsulta, type AcaoDaConsulta } from './consultas';
import { DialogoDaConsulta } from './DialogoDaConsulta';
import type { ConsultaMarcada, Crianca } from '../../../types/crescimento';

const RETIRADA = {
  desmarcar: { titulo: 'Desmarcar consulta?', confirmar: 'Desmarcar', feito: 'Consulta desmarcada' },
  naoAconteceu: { titulo: 'A consulta não aconteceu?', confirmar: 'Não aconteceu', feito: 'Consulta retirada' },
} as const;

function ConfirmarRetirada({
  criancaId,
  consulta,
  motivo,
  fechar,
  retirou,
}: Readonly<{
  criancaId: string;
  consulta: ConsultaMarcada;
  motivo: keyof typeof RETIRADA;
  fechar: () => void;
  retirou: (mensagem: string) => void;
}>) {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const { titulo, confirmar, feito } = RETIRADA[motivo];

  async function retirar() {
    setOcupado(true);
    setErro(null);
    try {
      await crescimentoApi.desmarcarConsulta(criancaId, consulta.id);
      retirou(feito);
    } catch (e) {
      setErro(mensagemDoErro(e));
      setOcupado(false);
    }
  }

  return (
    <ConfirmDialog
      open
      title={titulo}
      description={`${textoDaConsulta(consulta)}. Ela sai da agenda e dos avisos.`}
      confirmLabel={confirmar}
      destructive
      loading={ocupado}
      error={erro}
      onConfirm={retirar}
      onClose={fechar}
    />
  );
}

export function DialogosDaConsulta({
  crianca,
  acao,
  fechar,
  alterou,
}: Readonly<{ crianca: Crianca; acao: AcaoDaConsulta | null; fechar: () => void; alterou: () => void }>) {
  const { notify } = useToast();

  function concluir(mensagem: string) {
    fechar();
    notify(mensagem);
    alterou();
  }

  if (!acao) return null;
  if (acao.tipo === 'marcar' || acao.tipo === 'remarcar')
    return (
      <DialogoDaConsulta
        criancaId={crianca.id}
        consulta={acao.tipo === 'remarcar' ? acao.consulta : null}
        fechar={fechar}
        salvou={concluir}
      />
    );
  if (acao.tipo === 'registrar')
    return (
      <RegistroDialog
        crianca={crianca}
        aberto
        consulta={acao.consulta}
        onFechar={fechar}
        onSalvo={() => concluir('Consulta registrada no diário')}
      />
    );
  return (
    <ConfirmarRetirada
      criancaId={crianca.id}
      consulta={acao.consulta}
      motivo={acao.tipo}
      fechar={fechar}
      retirou={concluir}
    />
  );
}
