import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import PauseCircleOutlineIcon from '@mui/icons-material/PauseCircleOutlineOutlined';
import PlayCircleOutlineIcon from '@mui/icons-material/PlayCircleOutlineOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlineOutlined';
import { MenuDeAcoes, type AcaoDoMenu } from '../ui/MenuDeAcoes';

interface MenuDoMonitoradoProps {
  /** Nome acessível do botão ⋮, ex.: "Ações do produto Console". */
  rotulo: string;
  ativo: boolean;
  /** Texto da ação que apaga: "Excluir", "Remover". */
  rotuloExcluir?: string;
  primeiras?: AcaoDoMenu[];
  onEditar: () => void;
  onPausar?: () => void;
  onExcluir: () => void;
}

/** Menu ⋮ de um item monitorado por um robô: editar, pausar/retomar e excluir. */
export function MenuDoMonitorado({
  rotulo,
  ativo,
  rotuloExcluir = 'Excluir',
  primeiras = [],
  onEditar,
  onPausar,
  onExcluir,
}: Readonly<MenuDoMonitoradoProps>) {
  return (
    <MenuDeAcoes
      rotulo={rotulo}
      acoes={[
        ...primeiras,
        { rotulo: 'Editar', icone: <EditOutlinedIcon fontSize="small" />, onClick: onEditar },
        ...(onPausar
          ? [
              {
                rotulo: ativo ? 'Pausar monitoramento' : 'Retomar monitoramento',
                icone: ativo ? <PauseCircleOutlineIcon fontSize="small" /> : <PlayCircleOutlineIcon fontSize="small" />,
                onClick: onPausar,
              },
            ]
          : []),
        { rotulo: rotuloExcluir, icone: <DeleteOutlineIcon fontSize="small" />, onClick: onExcluir, perigo: true },
      ]}
    />
  );
}
