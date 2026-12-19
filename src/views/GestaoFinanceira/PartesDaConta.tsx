import type { ReactNode } from 'react';
import { Box, ButtonBase, FormControlLabel, InputAdornment, Stack, Switch, TextField, Typography } from '@mui/material';
import EventRepeatIcon from '@mui/icons-material/EventRepeat';
import { Grade } from '../../components/ui/Grade';
import { palette, tones } from '../../styles/tokens';
import type { TipoConta } from '../../types/contas';
import type { FormConta, MudarCampo, ResumoDaConta } from './formConta';

const TIPOS: { id: TipoConta; nome: string; descricao: string }[] = [
  { id: 'RECORRENTE', nome: 'Todo mês', descricao: 'Plano, escola, internet' },
  { id: 'PARCELADA', nome: 'Parcelada', descricao: 'Financiamento, IPTU' },
  { id: 'UNICA', nome: 'Uma vez', descricao: 'Conta avulsa' },
];

export function EscolhaDoTipo({ tipo, mudar }: Readonly<{ tipo: TipoConta; mudar: MudarCampo }>) {
  return (
    <Grade role="radiogroup" aria-label="Como ela se repete?" colunas={3} sx={{ gap: 1 }}>
      {TIPOS.map((t) => {
        const escolhido = tipo === t.id;
        return (
          <ButtonBase
            key={t.id}
            role="radio"
            aria-checked={escolhido}
            onClick={() => mudar('tipo', t.id)}
            sx={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-start',
              textAlign: 'left',
              minHeight: 60,
              px: 1.5,
              borderRadius: 2,
              border: `${escolhido ? 2 : 1}px solid ${escolhido ? palette.brand[600] : palette.gray[300]}`,
              bgcolor: escolhido ? tones.brand.bg : 'background.paper',
            }}
          >
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {t.nome}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {t.descricao}
            </Typography>
          </ButtonBase>
        );
      })}
    </Grade>
  );
}

export function CamposDaParcelada({ form, mudar }: Readonly<{ form: FormConta; mudar: MudarCampo }>) {
  return (
    <>
      <Grade colunas={{ xs: 2, sm: 3 }} sx={{ gap: 2 }}>
        <TextField
          label="Parcela no primeiro mês"
          type="number"
          value={form.parcelaAtual}
          onChange={(e) => mudar('parcelaAtual', e.target.value)}
          slotProps={{ htmlInput: { min: 1 } }}
        />
        <TextField
          label="Total de parcelas"
          type="number"
          value={form.totalParcelas}
          onChange={(e) => mudar('totalParcelas', e.target.value)}
          slotProps={{ htmlInput: { min: 1 } }}
          required
        />
        <TextField
          label="Juros a.m. (opcional)"
          value={form.juros}
          placeholder="ex.: 1,49"
          onChange={(e) => mudar('juros', e.target.value.replace(/[^\d,]/g, ''))}
          slotProps={{
            input: { endAdornment: <InputAdornment position="end">%</InputAdornment> },
            htmlInput: { inputMode: 'decimal' },
          }}
          sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}
        />
      </Grade>
      <Typography variant="caption" color="text.secondary" sx={{ mt: -1 }}>
        Financiamento já em andamento? Informe a parcela deste primeiro mês (ex.: 24 de 48). Os juros permitem calcular
        quanto você economiza antecipando parcelas.
      </Typography>
    </>
  );
}

function Opcao({
  ligada,
  mudar,
  titulo,
  explicacao,
  espacoAcima = 0,
}: Readonly<{
  ligada: boolean;
  mudar: (ligada: boolean) => void;
  titulo: string;
  explicacao: ReactNode;
  espacoAcima?: number;
}>) {
  return (
    <FormControlLabel
      control={<Switch checked={ligada} onChange={(e) => mudar(e.target.checked)} />}
      label={
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            {titulo}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {explicacao}
          </Typography>
        </Box>
      }
      sx={{ alignItems: 'flex-start', m: 0, mt: espacoAcima, gap: 1, '& .MuiSwitch-root': { mt: -0.5 } }}
    />
  );
}

export function OpcoesDaConta({ form, mudar }: Readonly<{ form: FormConta; mudar: MudarCampo }>) {
  return (
    <Box>
      <Opcao
        ligada={form.valorVariavel}
        mudar={(ligada) => mudar('valorVariavel', ligada)}
        titulo="Valor varia todo mês"
        explicacao="Água, luz e gás: o valor vira estimativa e você confirma quando a conta chegar"
      />
      <Opcao
        ligada={form.debitoAutomatico}
        mudar={(ligada) => mudar('debitoAutomatico', ligada)}
        titulo="Débito automático"
        explicacao="Marca como paga sozinha na data do vencimento"
        espacoAcima={1.5}
      />
    </Box>
  );
}

export function CaixaDoResumo({ resumo }: Readonly<{ resumo: ResumoDaConta }>) {
  return (
    <Stack
      direction="row"
      spacing={1.5}
      sx={{ p: 1.75, borderRadius: 2, bgcolor: palette.gray[50], border: `1px solid ${palette.gray[200]}` }}
    >
      <EventRepeatIcon sx={{ color: palette.brand[600], fontSize: 20, mt: 0.25 }} />
      <Box>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {resumo.titulo}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {resumo.texto}
        </Typography>
      </Box>
    </Stack>
  );
}
