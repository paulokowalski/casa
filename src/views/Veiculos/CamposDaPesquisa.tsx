import {
  Autocomplete,
  Box,
  Button,
  CircularProgress,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import type { OpcaoFipe } from '../../types/veiculos';
import { GRADE_DO_FORMULARIO } from './gradeDoFormulario';
import type { Opcoes } from './useOpcoes';
import type { ModoDaPesquisa, PesquisaFipe } from './usePesquisaFipe';

interface CampoDeOpcaoProps {
  rotulo: string;
  semOpcoes: string;
  opcoes: Opcoes;
  valor: OpcaoFipe | null;
  aoEscolher: (opcao: OpcaoFipe | null) => void;
  desabilitado: boolean;
  focarAoAbrir?: boolean;
}

function CampoDeOpcao({
  rotulo,
  semOpcoes,
  opcoes,
  valor,
  aoEscolher,
  desabilitado,
  focarAoAbrir,
}: Readonly<CampoDeOpcaoProps>) {
  return (
    <Autocomplete
      options={opcoes.opcoes}
      value={valor}
      onChange={(_, escolhida) => aoEscolher(escolhida)}
      getOptionLabel={(o) => o.nome}
      isOptionEqualToValue={(a, b) => a.codigo === b.codigo}
      loading={opcoes.carregando}
      disabled={desabilitado}
      noOptionsText={semOpcoes}
      renderInput={(p) => <TextField {...p} label={rotulo} autoFocus={focarAoAbrir} />}
    />
  );
}

function CampoDoAno({ pesquisa }: Readonly<{ pesquisa: PesquisaFipe }>) {
  const { anos } = pesquisa;
  return (
    <CampoDeOpcao
      rotulo="Ano-modelo"
      semOpcoes="Nenhum ano"
      opcoes={anos}
      valor={pesquisa.ano}
      aoEscolher={pesquisa.escolherAno}
      desabilitado={anos.opcoes.length === 0 && !anos.carregando}
    />
  );
}

function PorModelo({ pesquisa }: Readonly<{ pesquisa: PesquisaFipe }>) {
  return (
    <Box sx={GRADE_DO_FORMULARIO}>
      <CampoDeOpcao
        rotulo="Marca"
        semOpcoes="Nenhuma marca"
        opcoes={pesquisa.marcas}
        valor={pesquisa.marca}
        aoEscolher={pesquisa.escolherMarca}
        desabilitado={false}
        focarAoAbrir
      />
      <CampoDeOpcao
        rotulo="Modelo"
        semOpcoes="Nenhum modelo"
        opcoes={pesquisa.modelos}
        valor={pesquisa.modelo}
        aoEscolher={pesquisa.escolherModelo}
        desabilitado={!pesquisa.marca}
      />
      <CampoDoAno pesquisa={pesquisa} />
    </Box>
  );
}

function PorCodigo({ pesquisa }: Readonly<{ pesquisa: PesquisaFipe }>) {
  const { codigo, codigoValido } = pesquisa;
  return (
    <Box sx={GRADE_DO_FORMULARIO}>
      <TextField
        label="Código FIPE"
        value={codigo}
        onChange={(e) => pesquisa.digitarCodigo(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && pesquisa.buscarAnosDoCodigo()}
        placeholder="005329-5"
        error={codigo.trim() !== '' && !codigoValido}
        helperText="Está no documento ou no site da FIPE"
        autoFocus
      />
      <Button
        variant="outlined"
        startIcon={<SearchIcon />}
        onClick={pesquisa.buscarAnosDoCodigo}
        disabled={!codigoValido || pesquisa.anos.carregando}
        sx={{ alignSelf: 'start', height: 56 }}
      >
        Buscar anos
      </Button>
      <CampoDoAno pesquisa={pesquisa} />
    </Box>
  );
}

export function CamposDaPesquisa({ pesquisa }: Readonly<{ pesquisa: PesquisaFipe }>) {
  return (
    <>
      <ToggleButtonGroup
        size="small"
        exclusive
        value={pesquisa.modo}
        onChange={(_, modo: ModoDaPesquisa | null) => modo && pesquisa.trocarModo(modo)}
        aria-label="Como pesquisar"
      >
        <ToggleButton value="modelo">Por marca e modelo</ToggleButton>
        <ToggleButton value="codigo">Por código FIPE</ToggleButton>
      </ToggleButtonGroup>
      {pesquisa.modo === 'modelo' ? <PorModelo pesquisa={pesquisa} /> : <PorCodigo pesquisa={pesquisa} />}
      {pesquisa.consultando && (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', color: 'text.secondary' }}>
          <CircularProgress size={16} /> Consultando a FIPE...
        </Stack>
      )}
    </>
  );
}
