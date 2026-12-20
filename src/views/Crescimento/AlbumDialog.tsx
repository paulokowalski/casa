import { useEffect, useRef, useState } from 'react';
import { Button } from '@mui/material';
import IosShareRoundedIcon from '@mui/icons-material/IosShareRounded';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useToast } from '../../contexts/ToastContext';
import { crescimentoApi } from '../../services/crescimento';
import { compartilharCartao, gerarCartao } from './cartao';
import { descartarNovas } from './fotos';
import { hojeISO, numeroInvalido } from './formato';
import { CamposDoLugar, type MudarCampoDoLugar } from './CamposDoLugar';
import {
  dadosDoCartao,
  dadosParaGuardar,
  ehMesversario,
  formComRegistro,
  formInicialDoLugar,
  nomeDoArquivoDoCartao,
  podeGuardar,
  tituloDoDialogo,
  type FormDoLugar,
} from './albumDialog';
import type { Crianca, Foto, Lugar } from '../../types/crescimento';
import { BotaoComEspera } from '../../components/ui/BotaoComEspera';
import { Carregando } from '../../components/ui/Carregando';
import { mensagemDoErro } from '../../utils/erros';

/** Um lugar do álbum: escolher fotos, legenda, peso (mêsversário) e gerar o cartão. `lugar` null = novo momento especial. */
export function AlbumDialog({
  crianca,
  aberto,
  lugar,
  onFechar,
  onSalvo,
}: Readonly<{ crianca: Crianca; aberto: boolean; lugar: Lugar | null; onFechar: () => void; onSalvo: () => void }>) {
  const { notify } = useToast();
  const [form, setForm] = useState<FormDoLugar>(() => formInicialDoLugar(lugar, hojeISO()));
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState(false);
  const [enviandoFotos, setEnviandoFotos] = useState(false);
  const novas = useRef(new Set<string>());
  /** salvando ou enviando fotos: não deixa salvar nem fechar no meio */
  const travado = salvando || enviandoFotos;
  const pesoInvalido = ehMesversario(lugar) && numeroInvalido(form.peso);

  useEffect(() => {
    if (!aberto) return;
    novas.current.clear();
    setErro(null);
    setForm(formInicialDoLugar(lugar, hojeISO()));
    setFotos([]);
    setCarregando(false);
    if (!lugar?.registroId) return;
    // o diálogo pode fechar ou trocar de lugar antes da resposta: aí ela não pode preencher o formulário
    let ativo = true;
    setCarregando(true);
    crescimentoApi
      .registro(crianca.id, lugar.registroId)
      .then((r) => {
        if (!ativo) return;
        setFotos(r.fotos);
        setForm((atual) => formComRegistro(atual, r));
      })
      .catch((e: unknown) => {
        if (ativo) setErro(mensagemDoErro(e));
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [aberto, lugar, crianca.id]);

  const mudar: MudarCampoDoLugar = (campo, valor) => setForm((atual) => ({ ...atual, [campo]: valor }));

  async function fechar() {
    await descartarNovas(novas.current);
    onFechar();
  }

  async function salvar() {
    setSalvando(true);
    setErro(null);
    try {
      const dados = dadosParaGuardar(lugar, form, fotos);
      if (lugar) await crescimentoApi.salvarNoAlbum(crianca.id, lugar.chave, dados);
      else await crescimentoApi.novoEspecial(crianca.id, dados);
      novas.current.clear();
      notify('Guardado no álbum');
      onSalvo();
    } catch (e) {
      setErro(mensagemDoErro(e, 'Não foi possível guardar no álbum.'));
    } finally {
      setSalvando(false);
    }
  }

  async function tirar() {
    if (!lugar) return;
    setSalvando(true);
    try {
      await crescimentoApi.tirarDoAlbum(crianca.id, lugar.chave);
      setConfirmar(false);
      onSalvo();
    } catch (e) {
      setErro(mensagemDoErro(e, 'Não foi possível tirar do álbum.'));
      setConfirmar(false);
    } finally {
      setSalvando(false);
    }
  }

  async function cartao() {
    const capa = fotos[fotos.length - 1];
    if (!capa) return;
    setGerando(true);
    try {
      const blob = await gerarCartao(dadosDoCartao(lugar, form, crianca, capa));
      const r = await compartilharCartao(blob, nomeDoArquivoDoCartao(crianca, lugar));
      if (r === 'baixado') notify('Cartão baixado');
    } catch (e) {
      notify(mensagemDoErro(e, 'Não foi possível gerar o cartão.'), 'error');
    } finally {
      setGerando(false);
    }
  }

  const salvo = Boolean(lugar?.registroId);
  return (
    <>
      <Modal
        open={aberto}
        onClose={travado ? () => undefined : fechar}
        title={tituloDoDialogo(lugar)}
        actions={
          <>
            {salvo && crianca.podeEditar && (
              <Button color="error" onClick={() => setConfirmar(true)} disabled={travado} sx={{ mr: 'auto' }}>
                Tirar do álbum
              </Button>
            )}
            {salvo && fotos.length > 0 && (
              <BotaoComEspera variant="outlined" onClick={cartao} ocupado={gerando} startIcon={<IosShareRoundedIcon />}>
                Cartão
              </BotaoComEspera>
            )}
            {crianca.podeEditar && (
              <BotaoComEspera
                onClick={salvar}
                disabled={!podeGuardar({ travado, carregando, temFotos: fotos.length > 0, pesoInvalido })}
                ocupado={salvando}
              >
                Guardar
              </BotaoComEspera>
            )}
          </>
        }
      >
        {carregando ? (
          <Carregando compacto />
        ) : (
          <CamposDoLugar
            crianca={crianca}
            lugar={lugar}
            form={form}
            mudar={mudar}
            fotos={fotos}
            setFotos={setFotos}
            novas={novas}
            setEnviandoFotos={setEnviandoFotos}
            erro={erro}
          />
        )}
      </Modal>
      <ConfirmDialog
        open={confirmar}
        title="Tirar do álbum?"
        description="O registro e as fotos dele serão apagados (a foto de perfil continua guardada)."
        confirmLabel="Tirar"
        destructive
        loading={salvando}
        onConfirm={tirar}
        onClose={() => setConfirmar(false)}
      />
    </>
  );
}
