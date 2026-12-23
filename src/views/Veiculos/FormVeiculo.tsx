import { useState } from 'react';
import { Alert, Button, Stack, TextField, Typography } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { AcoesDoDialogo } from '../../components/ui/AcoesDoDialogo';
import { Modal } from '../../components/ui/Modal';
import { veiculosService } from '../../services/veiculos';
import type { ConsultaFipe, Veiculo, VeiculoInput } from '../../types/veiculos';
import { CamposDaFicha } from './CamposDaFicha';
import { CamposDaPesquisa } from './CamposDaPesquisa';
import { CaracteristicasFipe } from './CaracteristicasFipe';
import { FICHA_VAZIA, consultaDo, errosDa, fichaDo, fichaParaApi, type Ficha } from './fichaDoVeiculo';
import { useOpcoes, type Opcoes } from './useOpcoes';
import { usePesquisaFipe } from './usePesquisaFipe';
import { mensagemDoErro } from '../../utils/erros';

interface FormVeiculoProps {
  open: boolean;
  veiculo: Veiculo | null;
  onClose: () => void;
  onSalvo: (v: Veiculo) => void;
}

const PALAVRAS_DO_APELIDO = 2;
const apelidoDoModelo = (modelo: string) => modelo.split(' ').slice(0, PALAVRAS_DO_APELIDO).join(' ');

export function FormVeiculo(props: Readonly<FormVeiculoProps>) {
  const { open, veiculo } = props;
  const marcas = useOpcoes();
  const [abertura, setAbertura] = useState(0);
  const [visto, setVisto] = useState({ open, veiculo });
  if (visto.open !== open || visto.veiculo !== veiculo) {
    setVisto({ open, veiculo });
    if (open) setAbertura((n) => n + 1);
  }
  return <FormDoVeiculo key={abertura} {...props} marcas={marcas} />;
}

function FormDoVeiculo({ open, veiculo, onClose, onSalvo, marcas }: Readonly<FormVeiculoProps & { marcas: Opcoes }>) {
  const [apelido, setApelido] = useState(veiculo?.apelido ?? '');
  const [ficha, setFicha] = useState<Ficha>(() => (veiculo ? fichaDo(veiculo) : FICHA_VAZIA));
  const [fipe, setFipe] = useState<ConsultaFipe | null>(() => (veiculo ? consultaDo(veiculo) : null));
  const [pesquisando, setPesquisando] = useState(!veiculo);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const encontrado = (consulta: ConsultaFipe) => {
    setFipe(consulta);
    setPesquisando(false);
    if (!apelido.trim()) setApelido(apelidoDoModelo(consulta.modelo));
  };
  const pesquisa = usePesquisaFipe({ ativa: open && pesquisando, marcas, aoErrar: setErro, aoEncontrar: encontrado });

  const mudarFicha = (campo: keyof Ficha, valor: string) => setFicha((atual) => ({ ...atual, [campo]: valor }));
  const erros = errosDa(ficha);
  const invalido = !fipe || !apelido.trim() || Object.keys(erros).length > 0;

  const salvar = () => {
    if (invalido) return;
    const dados: VeiculoInput = {
      apelido: apelido.trim(),
      codigoFipe: fipe.codigoFipe,
      anoModelo: fipe.anoModelo,
      ficha: fichaParaApi(ficha),
    };
    setSalvando(true);
    setErro(null);
    (veiculo ? veiculosService.atualizar(veiculo.id, dados) : veiculosService.criar(dados))
      .then((salvo) => {
        onSalvo(salvo);
        onClose();
      })
      .catch((e: unknown) => setErro(mensagemDoErro(e)))
      .finally(() => setSalvando(false));
  };

  return (
    <Modal
      open={open}
      onClose={salvando ? () => undefined : onClose}
      title={veiculo ? 'Editar carro' : 'Novo carro'}
      maxWidth="md"
      actions={
        <AcoesDoDialogo onCancelar={onClose} onClick={salvar} disabled={invalido} ocupado={salvando}>
          {veiculo ? 'Salvar' : 'Cadastrar carro'}
        </AcoesDoDialogo>
      }
    >
      <Stack spacing={2.5}>
        <Typography variant="subtitle2">Pesquisa na tabela FIPE</Typography>
        {pesquisando && <CamposDaPesquisa pesquisa={pesquisa} />}
        {pesquisando && fipe && (
          <Button sx={{ alignSelf: 'start' }} onClick={() => setPesquisando(false)}>
            Manter {fipe.modelo}
          </Button>
        )}
        {!pesquisando && fipe && (
          <>
            <CaracteristicasFipe fipe={fipe} />
            <Button sx={{ alignSelf: 'start' }} startIcon={<SearchIcon />} onClick={() => setPesquisando(true)}>
              Pesquisar outro carro
            </Button>
          </>
        )}
        <TextField
          label="Nome do carro"
          value={apelido}
          onChange={(e) => setApelido(e.target.value)}
          placeholder="Ex.: Carro da família"
          slotProps={{ htmlInput: { maxLength: 60 } }}
          required
          fullWidth
        />
        <Typography variant="subtitle2">Ficha técnica (opcional)</Typography>
        <CamposDaFicha ficha={ficha} erros={erros} pedeQuilometragem={!veiculo} aoMudar={mudarFicha} />
        {erro && <Alert severity="error">{erro}</Alert>}
      </Stack>
    </Modal>
  );
}
