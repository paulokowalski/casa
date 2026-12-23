import { useCallback, useState } from 'react';
import { Stack } from '@mui/material';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { Carregando } from '../../components/ui/Carregando';
import { crescimentoApi } from '../../services/crescimento';
import { separarConsultas, type AcaoDaConsulta } from './consultas/consultas';
import { ConsultasMarcadas } from './consultas/ConsultasMarcadas';
import { ConsultasQuePassaram } from './consultas/ConsultasQuePassaram';
import { DialogosDaConsulta } from './consultas/DialogosDaConsulta';
import { LevarAConsulta } from './consultas/LevarAConsulta';
import { useCarregar } from './useCarregar';
import type { PropsAba } from '.';

export function ConsultasTela({ crianca, versao, alterou, ir }: Readonly<PropsAba>) {
  const { dados, erro, recarregar } = useCarregar(
    useCallback(() => crescimentoApi.consultas(crianca.id), [crianca.id]),
    versao,
  );
  const [acao, setAcao] = useState<AcaoDaConsulta | null>(null);
  const { passadas, proximas } = separarConsultas(dados ?? []);
  const { podeEditar } = crianca;

  return (
    <Stack spacing={2} sx={{ maxWidth: 820, pb: 4 }}>
      {erro && !dados && <AvisoErro mensagem={erro} tentar={recarregar} />}
      {!erro && !dados && <Carregando />}
      {dados && (
        <>
          <ConsultasQuePassaram passadas={passadas} podeEditar={podeEditar} agir={setAcao} />
          <ConsultasMarcadas proximas={proximas} podeEditar={podeEditar} agir={setAcao} />
        </>
      )}
      <LevarAConsulta crianca={crianca} versao={versao} ir={ir} />
      <DialogosDaConsulta crianca={crianca} acao={acao} fechar={() => setAcao(null)} alterou={alterou} />
    </Stack>
  );
}
