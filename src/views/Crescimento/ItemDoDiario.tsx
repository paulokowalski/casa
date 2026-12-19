import type { ReactNode } from 'react';
import { Box, Chip, IconButton, Stack, Typography } from '@mui/material';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded';
import MonitorWeightRoundedIcon from '@mui/icons-material/MonitorWeightRounded';
import MedicalServicesRoundedIcon from '@mui/icons-material/MedicalServicesRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import { Dica } from '../../components/ui/Dica';
import { cor } from './estilo';
import { dataCurta, dataLonga, gramas, mesDeVidaTexto, primeiroNome } from './formato';
import { textoDasMedidas, type GrupoDoMes } from './diario';
import { FotosDoRegistro } from './FotosDoRegistro';
import type { Foto, ItemLinhaDoTempo, Medicao, Registro, TipoRegistro } from '../../types/crescimento';

const TIPO: Record<TipoRegistro, { icone: ReactNode; cor: string; fundo: string; rotulo: string }> = {
  MOMENTO: { icone: <FavoriteRoundedIcon />, cor: cor.rosaForte, fundo: cor.rosaClaro, rotulo: 'Momento' },
  PESAGEM: { icone: <MonitorWeightRoundedIcon />, cor: cor.mentaForte, fundo: cor.mentaClaro, rotulo: 'Pesagem' },
  CONSULTA: { icone: <MedicalServicesRoundedIcon />, cor: cor.azulForte, fundo: cor.azulClaro, rotulo: 'Consulta' },
};

function Medidas({ m, ganho, dias }: Readonly<{ m: Medicao; ganho: number | null; dias: number | null }>) {
  return (
    <Typography variant="body2" sx={{ fontWeight: 600, color: cor.tinta }}>
      {textoDasMedidas(m)}
      {ganho != null && dias != null && (
        <Box component="span" sx={{ fontWeight: 400, color: cor.tintaSuave }}>
          {' '}
          ({gramas(ganho)} em {dias} dias)
        </Box>
      )}
    </Typography>
  );
}

export function ItemDoDiario({
  item,
  podeEditar,
  editar,
  excluirMedicao,
  verFotos,
}: Readonly<{
  item: ItemLinhaDoTempo;
  podeEditar: boolean;
  editar: (r: Registro) => void;
  excluirMedicao: (m: Medicao) => void;
  verFotos: (fotos: Foto[], i: number, r: Registro) => void;
}>) {
  const t = TIPO[item.tipo];
  const r = item.registro;
  const m = r?.medicao ?? item.medicao;
  const medicaoSolta = item.medicao;
  return (
    <Stack direction="row" spacing={1.5}>
      <Box
        sx={{
          width: 36,
          height: 36,
          borderRadius: '50%',
          bgcolor: t.fundo,
          color: t.cor,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          '& svg': { fontSize: 18 },
          mt: 0.5,
        }}
      >
        {t.icone}
      </Box>
      <Box sx={{ flex: 1, minWidth: 0, bgcolor: cor.papel, border: `1px solid ${cor.borda}`, borderRadius: 3, p: 1.5 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="caption" sx={{ color: cor.tintaSuave }}>
              {dataLonga(item.data)} · {item.idade}
              {r?.criadoPorNome && ` · ${primeiroNome(r.criadoPorNome)}`}
            </Typography>
            {r?.album && (
              <Chip
                size="small"
                icon={<AutoAwesomeRoundedIcon />}
                label={r.album.rotulo}
                sx={{
                  ml: 1,
                  height: 20,
                  bgcolor: cor.amareloClaro,
                  color: cor.amareloForte,
                  '& .MuiChip-icon': { color: cor.amareloForte, fontSize: 14 },
                }}
              />
            )}
          </Box>
          {podeEditar && r && (
            <IconButton size="small" aria-label="Editar" onClick={() => editar(r)} sx={{ mt: -0.5 }}>
              <EditOutlinedIcon fontSize="small" />
            </IconButton>
          )}
          {podeEditar && !r && medicaoSolta && (
            <Dica title="Excluir medição">
              <IconButton
                size="small"
                aria-label="Excluir medição"
                onClick={() => excluirMedicao(medicaoSolta)}
                sx={{ mt: -0.5 }}
              >
                <DeleteOutlineRoundedIcon fontSize="small" />
              </IconButton>
            </Dica>
          )}
        </Stack>
        {r?.tipo === 'CONSULTA' && (
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            Consulta{r.profissional && ` · ${r.profissional}`}
          </Typography>
        )}
        {m && <Medidas m={m} ganho={item.ganhoPesoGramas} dias={item.ganhoPesoDias} />}
        {r?.texto && (
          <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', mt: 0.5, color: cor.tinta }}>
            {r.texto}
          </Typography>
        )}
        {r?.proximaConsulta && (
          <Typography variant="body2" sx={{ color: cor.azulForte, mt: 0.5 }}>
            Retorno: {dataCurta(r.proximaConsulta)}
          </Typography>
        )}
        {r && <FotosDoRegistro fotos={r.fotos} abrir={(i) => verFotos(r.fotos, i, r)} />}
      </Box>
    </Stack>
  );
}

export function TituloDoMes({ grupo }: Readonly<{ grupo: GrupoDoMes }>) {
  return (
    <Typography
      component="h2"
      sx={{
        display: 'inline-block',
        fontWeight: 700,
        fontSize: '0.8125rem',
        bgcolor: cor.lilasClaro,
        color: cor.lilasForte,
        borderRadius: 999,
        px: 1.5,
        py: 0.25,
        mb: 1.25,
      }}
    >
      {mesDeVidaTexto(grupo.mes)}
    </Typography>
  );
}
