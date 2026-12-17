import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  CircularProgress,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  Stack,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { Modal } from '../../components/ui/Modal';
import { veiculosService } from '../../services/veiculos';
import type { ConsultaFipe, FichaTecnica, OpcaoFipe, Veiculo, VeiculoInput } from '../../types/veiculos';
import { inteiro, reais } from '../../utils/numeroDigitado';
import { formatCurrency } from '../../utils/format';

import { AcoesDoDialogo } from '../../components/ui/AcoesDoDialogo';
import { Grade } from '../../components/ui/Grade';

type Modo = 'modelo' | 'codigo';

interface Ficha {
  placa: string;
  cor: string;
  motor: string;
  potenciaCv: string;
  cambio: string;
  consumoCidade: string;
  consumoEstrada: string;
  quilometragem: string;
  observacoes: string;
}

const FICHA_VAZIA: Ficha = {
  placa: '',
  cor: '',
  motor: '',
  potenciaCv: '',
  cambio: '',
  consumoCidade: '',
  consumoEstrada: '',
  quilometragem: '',
  observacoes: '',
};

const texto = (v: string | number | null) => (v === null ? '' : String(v).replace('.', ','));

function fichaDo(v: Veiculo): Ficha {
  const f = v.ficha;
  return {
    placa: f.placa ?? '',
    cor: f.cor ?? '',
    motor: f.motor ?? '',
    potenciaCv: texto(f.potenciaCv),
    cambio: f.cambio ?? '',
    consumoCidade: texto(f.consumoCidade),
    consumoEstrada: texto(f.consumoEstrada),
    quilometragem: texto(f.quilometragem),
    observacoes: f.observacoes ?? '',
  };
}

function consultaDo(v: Veiculo): ConsultaFipe {
  return {
    codigoFipe: v.codigoFipe,
    anoModelo: v.anoModelo,
    marca: v.marca,
    modelo: v.modelo,
    ano: v.ano,
    combustivel: v.combustivel,
    valor: v.valorAtual ?? 0,
    mesReferencia: v.mesReferencia ?? '',
  };
}

type Erros = Partial<Record<keyof Ficha, string>>;

const PLACA = /^[A-Za-z]{3}-?\d[A-Za-z0-9]\d{2}$/;
/** km/l com até 3 dígitos e no máximo uma casa decimal (vírgula ou ponto), como a API aceita. */
const CONSUMO = /^\d{1,3}([.,]\d)?$/;

function errosDa(f: Ficha): Erros {
  const e: Erros = {};
  if (f.placa.trim() && !PLACA.test(f.placa.trim())) e.placa = 'Ex.: ABC1D23 ou ABC-1234';
  const potencia = inteiro(f.potenciaCv);
  if (potencia !== null && !(potencia > 0 && potencia <= 2000)) e.potenciaCv = 'Número inteiro';
  const km = inteiro(f.quilometragem.replace(/\./g, ''));
  if (km !== null && Number.isNaN(km)) e.quilometragem = 'Número inteiro';
  for (const campo of ['consumoCidade', 'consumoEstrada'] as const) {
    const t = f[campo].trim();
    if (t && !(CONSUMO.test(t) && (reais(t) ?? 0) > 0)) e[campo] = 'Ex.: 9,5';
  }
  return e;
}

const vazioENulo = (t: string) => (t.trim() === '' ? null : t.trim());

function fichaParaApi(f: Ficha): FichaTecnica {
  return {
    placa: vazioENulo(f.placa),
    cor: vazioENulo(f.cor),
    motor: vazioENulo(f.motor),
    potenciaCv: inteiro(f.potenciaCv),
    cambio: vazioENulo(f.cambio),
    consumoCidade: reais(f.consumoCidade),
    consumoEstrada: reais(f.consumoEstrada),
    quilometragem: inteiro(f.quilometragem.replace(/\./g, '')),
    observacoes: vazioENulo(f.observacoes),
  };
}

/** Lista que muda a cada escolha; ignora respostas de uma escolha anterior. */
function useOpcoes() {
  const [opcoes, setOpcoes] = useState<OpcaoFipe[]>([]);
  const [carregando, setCarregando] = useState(false);
  const seq = useRef(0);
  const carregar = useCallback((pedido: Promise<OpcaoFipe[]> | null, onErro: (m: string) => void) => {
    const minha = ++seq.current;
    setOpcoes([]);
    if (!pedido) {
      setCarregando(false);
      return;
    }
    setCarregando(true);
    pedido
      .then((o) => minha === seq.current && setOpcoes(o))
      .catch((e: Error) => minha === seq.current && onErro(e.message))
      .finally(() => minha === seq.current && setCarregando(false));
  }, []);
  return { opcoes, carregando, carregar };
}

export function CaracteristicasFipe({ fipe }: Readonly<{ fipe: ConsultaFipe }>) {
  const itens: [string, string][] = [
    ['Marca', fipe.marca],
    ['Modelo', fipe.modelo],
    ['Ano-modelo', fipe.ano >= 32000 ? 'Zero km' : String(fipe.ano)],
    ['Combustível', fipe.combustivel],
    ['Código FIPE', fipe.codigoFipe],
    ['Valor FIPE', fipe.valor ? `${formatCurrency(fipe.valor)} (${fipe.mesReferencia})` : '—'],
  ];
  return (
    <Grade
      aria-label="Dados da tabela FIPE"
      colunas={{ xs: 2, sm: 3 }}
      sx={{ gap: 1.5, p: 2, borderRadius: 2, bgcolor: 'action.hover' }}
    >
      {itens.map(([rotulo, valor]) => (
        <Box key={rotulo} sx={{ minWidth: 0 }}>
          <Typography variant="caption" color="text.secondary">
            {rotulo}
          </Typography>
          <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
            {valor}
          </Typography>
        </Box>
      ))}
    </Grade>
  );
}

interface FormVeiculoProps {
  open: boolean;
  /** Carro a editar; sem ele, cadastra um novo. */
  veiculo: Veiculo | null;
  onClose: () => void;
  onSalvo: (v: Veiculo) => void;
}

/**
 * Cada abertura (ou troca do carro aberto) monta o formulário de novo, pela key, e ele começa com os dados do carro.
 * Fechar não muda a key: o conteúdo fica enquanto o diálogo some. As marcas ficam aqui e são pedidas uma vez só.
 */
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

function FormDoVeiculo({
  open,
  veiculo,
  onClose,
  onSalvo,
  marcas,
}: Readonly<FormVeiculoProps & { marcas: ReturnType<typeof useOpcoes> }>) {
  const [apelido, setApelido] = useState(veiculo?.apelido ?? '');
  const [ficha, setFicha] = useState<Ficha>(() => (veiculo ? fichaDo(veiculo) : FICHA_VAZIA));
  const [fipe, setFipe] = useState<ConsultaFipe | null>(() => (veiculo ? consultaDo(veiculo) : null));
  const [pesquisando, setPesquisando] = useState(!veiculo);
  const [modo, setModo] = useState<Modo>('modelo');
  const [marca, setMarca] = useState<OpcaoFipe | null>(null);
  const [modelo, setModelo] = useState<OpcaoFipe | null>(null);
  const [ano, setAno] = useState<OpcaoFipe | null>(null);
  const [codigo, setCodigo] = useState('');
  const [consultando, setConsultando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const modelos = useOpcoes();
  const anos = useOpcoes();
  const consulta = useRef(0);

  const limparBusca = () => {
    consulta.current++;
    setConsultando(false);
    setMarca(null);
    setModelo(null);
    setAno(null);
    setCodigo('');
    modelos.carregar(null, setErro);
    anos.carregar(null, setErro);
  };

  const { carregar: carregarMarcas } = marcas;
  const semMarcas = marcas.opcoes.length === 0;
  useEffect(() => {
    if (open && pesquisando && modo === 'modelo' && semMarcas) carregarMarcas(veiculosService.marcas(), setErro);
  }, [open, pesquisando, modo, semMarcas, carregarMarcas]);

  const consultar = (pedido: Promise<ConsultaFipe>) => {
    const minha = ++consulta.current;
    setConsultando(true);
    setErro(null);
    pedido
      .then((c) => {
        if (minha !== consulta.current) return;
        setFipe(c);
        setPesquisando(false);
        if (!apelido.trim()) setApelido(c.modelo.split(' ').slice(0, 2).join(' '));
      })
      .catch((e: Error) => minha === consulta.current && setErro(e.message))
      .finally(() => minha === consulta.current && setConsultando(false));
  };

  const escolherMarca = (m: OpcaoFipe | null) => {
    setMarca(m);
    setModelo(null);
    setAno(null);
    anos.carregar(null, setErro);
    modelos.carregar(m ? veiculosService.modelos(m.codigo) : null, setErro);
  };

  const escolherModelo = (m: OpcaoFipe | null) => {
    setModelo(m);
    setAno(null);
    anos.carregar(m && marca ? veiculosService.anos(marca.codigo, m.codigo) : null, setErro);
  };

  const escolherAno = (a: OpcaoFipe | null) => {
    setAno(a);
    if (!a) return;
    if (modo === 'codigo') consultar(veiculosService.consultar(codigo.trim(), a.codigo));
    else if (marca && modelo) consultar(veiculosService.consultarModelo(marca.codigo, modelo.codigo, a.codigo));
  };

  const codigoValido = /^\d{6}-\d$/.test(codigo.trim());
  const buscarCodigo = () => {
    if (!codigoValido) return;
    setAno(null);
    setErro(null);
    anos.carregar(veiculosService.anosDoCodigo(codigo.trim()), setErro);
  };

  const set = <K extends keyof Ficha>(k: K, v: string) => setFicha((atual) => ({ ...atual, [k]: v }));
  const erros = errosDa(ficha);
  const invalido = !fipe || !apelido.trim() || Object.keys(erros).length > 0;

  const salvar = () => {
    if (invalido || !fipe) return;
    const dados: VeiculoInput = {
      apelido: apelido.trim(),
      codigoFipe: fipe.codigoFipe,
      anoModelo: fipe.anoModelo,
      ficha: fichaParaApi(ficha),
    };
    setSalvando(true);
    setErro(null);
    (veiculo ? veiculosService.atualizar(veiculo.id, dados) : veiculosService.criar(dados))
      .then((v) => {
        onSalvo(v);
        onClose();
      })
      .catch((e: Error) => setErro(e.message))
      .finally(() => setSalvando(false));
  };

  const grade = { display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' } } as const;
  const campoAno = (
    <Autocomplete
      options={anos.opcoes}
      value={ano}
      onChange={(_, v) => escolherAno(v)}
      getOptionLabel={(o) => o.nome}
      isOptionEqualToValue={(a, b) => a.codigo === b.codigo}
      loading={anos.carregando}
      disabled={anos.opcoes.length === 0 && !anos.carregando}
      noOptionsText="Nenhum ano"
      renderInput={(p) => <TextField {...p} label="Ano-modelo" />}
    />
  );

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
        {pesquisando ? (
          <>
            <ToggleButtonGroup
              size="small"
              exclusive
              value={modo}
              onChange={(_, v: Modo | null) => {
                if (!v) return;
                setModo(v);
                limparBusca();
              }}
              aria-label="Como pesquisar"
            >
              <ToggleButton value="modelo">Por marca e modelo</ToggleButton>
              <ToggleButton value="codigo">Por código FIPE</ToggleButton>
            </ToggleButtonGroup>
            {modo === 'modelo' ? (
              <Box sx={grade}>
                <Autocomplete
                  options={marcas.opcoes}
                  value={marca}
                  onChange={(_, v) => escolherMarca(v)}
                  getOptionLabel={(o) => o.nome}
                  isOptionEqualToValue={(a, b) => a.codigo === b.codigo}
                  loading={marcas.carregando}
                  noOptionsText="Nenhuma marca"
                  renderInput={(p) => <TextField {...p} label="Marca" autoFocus />}
                />
                <Autocomplete
                  options={modelos.opcoes}
                  value={modelo}
                  onChange={(_, v) => escolherModelo(v)}
                  getOptionLabel={(o) => o.nome}
                  isOptionEqualToValue={(a, b) => a.codigo === b.codigo}
                  loading={modelos.carregando}
                  disabled={!marca}
                  noOptionsText="Nenhum modelo"
                  renderInput={(p) => <TextField {...p} label="Modelo" />}
                />
                {campoAno}
              </Box>
            ) : (
              <Box sx={grade}>
                <TextField
                  label="Código FIPE"
                  value={codigo}
                  onChange={(e) => {
                    setCodigo(e.target.value);
                    setAno(null);
                    anos.carregar(null, setErro);
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && buscarCodigo()}
                  placeholder="005329-5"
                  error={codigo.trim() !== '' && !codigoValido}
                  helperText="Está no documento ou no site da FIPE"
                  autoFocus
                />
                <Button
                  variant="outlined"
                  startIcon={<SearchIcon />}
                  onClick={buscarCodigo}
                  disabled={!codigoValido || anos.carregando}
                  sx={{ alignSelf: 'start', height: 56 }}
                >
                  Buscar anos
                </Button>
                {campoAno}
              </Box>
            )}
            {consultando && (
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', color: 'text.secondary' }}>
                <CircularProgress size={16} /> Consultando a FIPE...
              </Stack>
            )}
            {fipe && (
              <Button sx={{ alignSelf: 'start' }} onClick={() => setPesquisando(false)}>
                Manter {fipe.modelo}
              </Button>
            )}
          </>
        ) : (
          fipe && (
            <>
              <CaracteristicasFipe fipe={fipe} />
              <Button sx={{ alignSelf: 'start' }} startIcon={<SearchIcon />} onClick={() => setPesquisando(true)}>
                Pesquisar outro carro
              </Button>
            </>
          )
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
        <Box sx={grade}>
          <TextField
            label="Placa"
            value={ficha.placa}
            onChange={(e) => set('placa', e.target.value.toUpperCase())}
            error={!!erros.placa}
            helperText={erros.placa}
          />
          <TextField
            label="Cor"
            value={ficha.cor}
            onChange={(e) => set('cor', e.target.value)}
            slotProps={{ htmlInput: { maxLength: 30 } }}
          />
          <TextField
            label="Quilometragem"
            value={ficha.quilometragem}
            onChange={(e) => set('quilometragem', e.target.value)}
            slotProps={{ htmlInput: { inputMode: 'numeric' } }}
            error={!!erros.quilometragem}
            helperText={erros.quilometragem}
          />
          <TextField
            label="Motor"
            value={ficha.motor}
            onChange={(e) => set('motor', e.target.value)}
            placeholder="2.0 16V turbo"
            slotProps={{ htmlInput: { maxLength: 60 } }}
          />
          <TextField
            label="Potência (cv)"
            value={ficha.potenciaCv}
            onChange={(e) => set('potenciaCv', e.target.value)}
            slotProps={{ htmlInput: { inputMode: 'numeric' } }}
            error={!!erros.potenciaCv}
            helperText={erros.potenciaCv}
          />
          <TextField
            label="Câmbio"
            value={ficha.cambio}
            onChange={(e) => set('cambio', e.target.value)}
            placeholder="Automático"
            slotProps={{ htmlInput: { maxLength: 30 } }}
          />
          <TextField
            label="Consumo cidade (km/l)"
            value={ficha.consumoCidade}
            onChange={(e) => set('consumoCidade', e.target.value)}
            slotProps={{ htmlInput: { inputMode: 'decimal' } }}
            error={!!erros.consumoCidade}
            helperText={erros.consumoCidade}
          />
          <TextField
            label="Consumo estrada (km/l)"
            value={ficha.consumoEstrada}
            onChange={(e) => set('consumoEstrada', e.target.value)}
            slotProps={{ htmlInput: { inputMode: 'decimal' } }}
            error={!!erros.consumoEstrada}
            helperText={erros.consumoEstrada}
          />
        </Box>
        <TextField
          label="Observações"
          value={ficha.observacoes}
          onChange={(e) => set('observacoes', e.target.value)}
          slotProps={{ htmlInput: { maxLength: 500 } }}
          multiline
          minRows={2}
          fullWidth
        />
        {erro && <Alert severity="error">{erro}</Alert>}
      </Stack>
    </Modal>
  );
}
