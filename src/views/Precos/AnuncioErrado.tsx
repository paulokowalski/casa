import { useEffect, useState } from 'react';
import { Box, FormControlLabel, Radio, RadioGroup, Stack, Typography } from '@mui/material';
import { AvisoErro } from '../../components/ui/AvisoErro';
import { Carregando } from '../../components/ui/Carregando';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { precosService } from '../../services/precos';
import type { PalavraDoAnuncio, ProdutoMonitorado } from '../../types/precos';
import { mensagemDoErro } from '../../utils/erros';
import { mensagemDaPalavraProibida, oQueAPalavraTira } from './anuncioErrado';

function EscolhaDaPalavra({
  palavras,
  escolhida,
  onEscolher,
}: Readonly<{ palavras: PalavraDoAnuncio[]; escolhida: PalavraDoAnuncio | null; onEscolher: (p: string) => void }>) {
  if (palavras.length === 0)
    return (
      <Typography variant="body2" color="text.secondary">
        Todas as palavras deste anúncio fazem parte da busca, então nenhuma pode ser proibida. Edite o produto e mude as
        palavras obrigatórias ou o preço mínimo.
      </Typography>
    );
  return (
    <>
      <RadioGroup
        aria-label="Palavra a proibir"
        value={escolhida?.palavra ?? ''}
        onChange={(_e, palavra) => onEscolher(palavra)}
      >
        {palavras.map((p) => (
          <FormControlLabel
            key={p.palavra}
            value={p.palavra}
            control={<Radio />}
            sx={{ minHeight: 44 }}
            label={
              <>
                <b>{p.palavra}</b>{' '}
                <Typography component="span" variant="body2" color="text.secondary">
                  {oQueAPalavraTira(p)}
                </Typography>
              </>
            }
          />
        ))}
      </RadioGroup>
      {escolhida && (
        <Box>
          <Typography variant="subtitle2">Saem do histórico, com os alertas:</Typography>
          <Box component="ul" aria-label="Anúncios que saem" sx={{ m: 0, pl: 2.5, overflowWrap: 'anywhere' }}>
            {escolhida.anuncios.map((titulo) => (
              <Typography key={titulo} component="li" variant="body2">
                {titulo}
              </Typography>
            ))}
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Confira a lista: não dá para desfazer.
          </Typography>
        </Box>
      )}
    </>
  );
}

interface AnuncioErradoProps {
  produto: ProdutoMonitorado;
  titulo: string;
  onClose: () => void;
  onProibida: (mensagem: string) => void;
}

export function AnuncioErrado({ produto, titulo, onClose, onProibida }: Readonly<AnuncioErradoProps>) {
  const [palavras, setPalavras] = useState<PalavraDoAnuncio[] | null>(null);
  const [erroDaLeitura, setErroDaLeitura] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const [palavra, setPalavra] = useState<string | null>(null);
  const [gravando, setGravando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let vale = true;
    precosService
      .palavrasDoAnuncio(produto.id, titulo)
      .then((lidas) => vale && setPalavras(lidas))
      .catch((e: unknown) => vale && setErroDaLeitura(mensagemDoErro(e)));
    return () => {
      vale = false;
    };
  }, [produto.id, titulo, tentativa]);

  const tentarDeNovo = () => {
    setErroDaLeitura(null);
    setTentativa((n) => n + 1);
  };

  const escolhida = palavras?.find((p) => p.palavra === palavra) ?? null;

  const proibir = () => {
    if (!escolhida) return;
    setGravando(true);
    setErro(null);
    precosService
      .proibirPalavra(produto.id, escolhida.palavra)
      .then(({ precosApagados }) => {
        onProibida(mensagemDaPalavraProibida(escolhida.palavra, precosApagados));
        onClose();
      })
      .catch((e: unknown) => {
        setErro(mensagemDoErro(e));
        setGravando(false);
      });
  };

  return (
    <ConfirmDialog
      open
      title="Não é este produto"
      description={
        <>
          O anúncio <b>{titulo}</b> não é <b>{produto.nome}</b>? Escolha uma palavra que só o anúncio errado tem: o robô
          deixa de aceitar anúncios com ela.
        </>
      }
      confirmLabel="Proibir e apagar"
      destructive
      loading={gravando}
      confirmDisabled={!escolhida}
      error={erro}
      onConfirm={proibir}
      onClose={onClose}
    >
      <Stack spacing={1.5} sx={{ mt: 2 }}>
        {erroDaLeitura && <AvisoErro mensagem={erroDaLeitura} tentar={tentarDeNovo} />}
        {!erroDaLeitura && !palavras && <Carregando linhas={2} />}
        {palavras && <EscolhaDaPalavra palavras={palavras} escolhida={escolhida} onEscolher={setPalavra} />}
      </Stack>
    </ConfirmDialog>
  );
}
