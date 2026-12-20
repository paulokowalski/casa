import { mensagemDoErro } from '../../utils/erros';
import { useState, useCallback } from 'react';
import { Alert, Box, Stack } from '@mui/material';
import { useToast } from '../../contexts/ToastContext';
import { crescimentoApi } from '../../services/crescimento';
import { Carregando } from '../../components/ui/Carregando';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { hojeISO } from './formato';
import { useCarregar } from './useCarregar';
import { formDaEdicao, ultimoLocalUsado, type Edicao, type FormVacina } from './vacinas';
import { GrupoDeDoses, OutrasVacinas, ResumoDasVacinas } from './PartesDasVacinas';
import { RegistroDaVacina } from './RegistroDaVacina';
import type { PropsAba } from '.';

const FORM_VAZIO: FormVacina = { nome: '', data: '', lote: '', local: '' };

export function VacinasTela({ crianca, versao, alterou }: Readonly<PropsAba>) {
  const { notify } = useToast();
  const { dados, erro, recarregar } = useCarregar(
    useCallback(() => crescimentoApi.vacinas(crianca.id), [crianca.id]),
    versao,
  );
  const [edicao, setEdicao] = useState<Edicao | null>(null);
  const [form, setForm] = useState<FormVacina>(FORM_VAZIO);
  const [ocupado, setOcupado] = useState(false);

  function abrir(nova: Edicao) {
    setEdicao(nova);
    setForm(formDaEdicao(nova, ultimoLocalUsado(dados?.grupos ?? []), hojeISO()));
  }

  const mudar = (campo: keyof FormVacina, valor: string) => setForm((atual) => ({ ...atual, [campo]: valor }));

  async function executar(acao: () => Promise<unknown>, mensagem: string) {
    setOcupado(true);
    try {
      await acao();
      setEdicao(null);
      notify(mensagem);
      alterou();
    } catch (e) {
      notify(mensagemDoErro(e), 'error');
    } finally {
      setOcupado(false);
    }
  }

  if (erro && !dados) return <AvisoErro mensagem={erro} tentar={recarregar} />;
  if (!dados) return <Carregando />;

  const salvar = () => {
    const corpo = { aplicadaEm: form.data, lote: form.lote, local: form.local };
    if (edicao?.tipo === 'dose')
      executar(() => crescimentoApi.aplicarVacina(crianca.id, edicao.dose.id, corpo), 'Vacina registrada');
    else if (edicao?.tipo === 'extra')
      executar(async () => {
        // a API não edita vacina extra: cria a nova ANTES de apagar a antiga, para uma falha no meio não perder o
        // registro (no pior caso fica duplicado e o aviso diz qual apagar)
        await crescimentoApi.aplicarExtra(crianca.id, { ...corpo, nome: form.nome });
        if (edicao.extra) {
          try {
            await crescimentoApi.removerVacina(crianca.id, edicao.extra.id);
          } catch {
            alterou();
            throw new Error(
              `A vacina foi salva, mas o registro antigo de "${edicao.extra.nome}" ficou duplicado. Desfaça o antigo.`,
            );
          }
        }
      }, 'Vacina registrada');
  };
  const desfazer = () => {
    const id = edicao?.tipo === 'dose' ? edicao.dose.id : edicao?.extra?.id;
    if (id) executar(() => crescimentoApi.removerVacina(crianca.id, id), 'Registro desfeito');
  };

  return (
    <Box sx={{ maxWidth: 820 }}>
      <ResumoDasVacinas vacinas={dados} />
      <Alert severity="info" sx={{ mb: 2 }}>
        {dados.aviso}
      </Alert>
      <Stack spacing={1.5}>
        {dados.grupos.map((grupo) => (
          <GrupoDeDoses key={grupo.idadeMeses} grupo={grupo} podeEditar={crianca.podeEditar} abrir={abrir} />
        ))}
        <OutrasVacinas extras={dados.extras} podeEditar={crianca.podeEditar} abrir={abrir} />
      </Stack>
      <RegistroDaVacina
        edicao={edicao}
        form={form}
        mudar={mudar}
        nascimento={crianca.nascimento}
        ocupado={ocupado}
        salvar={salvar}
        desfazer={desfazer}
        fechar={() => setEdicao(null)}
      />
    </Box>
  );
}
