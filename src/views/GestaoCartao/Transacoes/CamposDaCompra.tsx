import { Alert, MenuItem, TextField } from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { useUsuario } from '../../../contexts/AuthContext';
import { usePessoa } from '../../../contexts/PessoaContext';
import type { InfoCancelamento } from '../../../lib/financas/parcelas';
import { valorParcelaDe } from '../../../lib/financas/parcelas';
import { opcoesDeFatura } from '../../../lib/financas/primeiraFatura';
import {
  PARCELAS_POSSIVEIS,
  ajudaDaFatura,
  cartaoDaCompra,
  type DadosDaCompra,
  type ModoDaCompra,
} from '../../../lib/financas/transacao';
import type { Item, TipoDeLancamento } from '../../../types/financas';
import { formatCurrency, maskCurrencyInput, parseCurrency } from '../../../utils/format';
import { Grade } from '../../../components/ui/Grade';

interface CamposDaCompraProps {
  dados: DadosDaCompra;
  mudar: <K extends keyof DadosDaCompra>(campo: K, valor: DadosDaCompra[K]) => void;
  modo: ModoDaCompra;
  cancelamento: InfoCancelamento | null;
  categorias: Item[];
  tiposLancamento: TipoDeLancamento[];
}

const rotuloDaParcela = (numero: number, valor: number) =>
  valor > 0 && numero > 1 ? `${numero}x de ${formatCurrency(valorParcelaDe(valor, numero))}` : `${numero}x`;

function CampoDaPessoa({ dados, mudar }: Readonly<Pick<CamposDaCompraProps, 'dados' | 'mudar'>>) {
  const { pessoas } = usePessoa();
  const usuario = useUsuario();
  return (
    <TextField
      select
      label="Pessoa"
      required
      value={dados.pessoas[0] ?? ''}
      onChange={(e) => mudar('pessoas', e.target.value ? [e.target.value] : [])}
      fullWidth
      disabled={!usuario.isAdmin}
      helperText=" "
    >
      {pessoas.map((p) => (
        <MenuItem key={p.id} value={p.nome}>
          {p.nome.toUpperCase()}
        </MenuItem>
      ))}
    </TextField>
  );
}

const listaEscolhida = (valor: unknown): string[] =>
  Array.isArray(valor) ? valor.map(String) : String(valor).split(',').filter(Boolean);

const avisoDaDivisao = (quantidade: number) =>
  quantidade > 1 ? `O valor será dividido igualmente entre ${quantidade} pessoas. Cada uma verá só a sua parte.` : ' ';

function CampoDasPessoas({ dados, mudar }: Readonly<Pick<CamposDaCompraProps, 'dados' | 'mudar'>>) {
  const { pessoas } = usePessoa();
  return (
    <TextField
      select
      label="Pessoa(s)"
      required
      value={dados.pessoas}
      onChange={(e) => mudar('pessoas', listaEscolhida(e.target.value))}
      fullWidth
      slotProps={{ select: { multiple: true, renderValue: (s) => (Array.isArray(s) ? s.join(', ') : String(s)) } }}
      helperText={avisoDaDivisao(dados.pessoas.length)}
    >
      {pessoas.map((p) => (
        <MenuItem key={p.id} value={p.nome}>
          {p.nome.toUpperCase()}
        </MenuItem>
      ))}
    </TextField>
  );
}

export function CamposDaCompra({
  dados,
  mudar,
  modo,
  cancelamento,
  categorias,
  tiposLancamento,
}: Readonly<CamposDaCompraProps>) {
  const valor = parseCurrency(dados.valor);
  const cancelada = cancelamento !== null;
  return (
    <Grade colunas={{ xs: 1, sm: 2 }} sx={{ p: 3, gap: 2, alignContent: 'start' }}>
      {cancelamento && (
        <Alert severity="warning" icon={<InfoOutlinedIcon />} sx={{ gridColumn: '1 / -1' }}>
          Compra cancelada ({cancelamento.pagas} de {cancelamento.totalOriginal} pagas). Para mudar parcelas, use a aba
          “Cancelamento”.
        </Alert>
      )}
      <TextField
        label="Produto"
        required
        value={dados.produto}
        onChange={(e) => mudar('produto', e.target.value)}
        fullWidth
        sx={{ gridColumn: '1 / -1' }}
        autoFocus={modo === 'nova'}
      />
      <TextField
        label="Valor da compra"
        required
        value={dados.valor}
        onChange={(e) => mudar('valor', maskCurrencyInput(e.target.value))}
        fullWidth
        disabled={cancelada}
        helperText={
          cancelada
            ? 'Compra cancelada: desfaça o cancelamento para mudar o valor'
            : 'Use “-” na frente para estornos/créditos'
        }
        slotProps={{ htmlInput: { inputMode: 'decimal' } }}
      />
      <TextField
        label="Data da compra"
        required
        type="date"
        value={dados.data}
        onChange={(e) => mudar('data', e.target.value)}
        fullWidth
        slotProps={{ inputLabel: { shrink: true } }}
      />
      <TextField
        select
        label="Parcelas"
        value={dados.numeroParcelas}
        onChange={(e) => mudar('numeroParcelas', Number(e.target.value))}
        fullWidth
        disabled={cancelada}
      >
        {PARCELAS_POSSIVEIS.map((n) => (
          <MenuItem key={n} value={n}>
            {rotuloDaParcela(n, valor)}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        select
        label="Cartão"
        required
        value={dados.tipoId}
        onChange={(e) => mudar('tipoId', e.target.value)}
        fullWidth
      >
        {tiposLancamento.map((t) => (
          <MenuItem key={t.codigo} value={t.codigo}>
            {t.descricao.toUpperCase()}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        select
        label="Fatura"
        value={dados.fatura}
        onChange={(e) => mudar('fatura', e.target.value)}
        helperText={ajudaDaFatura(dados.origemDaFatura, cartaoDaCompra(dados.tipoId, tiposLancamento))}
        fullWidth
      >
        {opcoesDeFatura(dados.data, dados.fatura).map((o) => (
          <MenuItem key={o.valor} value={o.valor}>
            {o.rotulo}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        select
        label="Categoria"
        value={dados.categoriaId}
        onChange={(e) => mudar('categoriaId', e.target.value)}
        required
        fullWidth
      >
        {categorias.map((c) => (
          <MenuItem key={c.codigo} value={c.codigo}>
            {c.descricao}
          </MenuItem>
        ))}
      </TextField>
      {modo === 'edicao' ? (
        <CampoDaPessoa dados={dados} mudar={mudar} />
      ) : (
        <CampoDasPessoas dados={dados} mudar={mudar} />
      )}
    </Grade>
  );
}
