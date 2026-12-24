import { useCallback, useEffect, useRef, useState } from 'react';
import type { AxiosRequestConfig } from 'axios';
import { useToast } from '../contexts/ToastContext';
import { SOBREVIVE_A_SAIDA } from '../services/api';
import { mensagemDoErro } from '../utils/erros';

interface Opcoes {
  /** Chama a API que apaga de verdade; `config` vem quando a página está fechando (keepalive). */
  apagar: (id: string, config?: AxiosRequestConfig) => Promise<void>;
  /** Depois de apagar (ex.: ler a lista de novo). */
  aoApagar?: () => void;
}

const mensagemDe = (e: unknown) => mensagemDoErro(e, 'Não foi possível excluir.');

/**
 * Exclusão com "Desfazer": o item some da tela na hora e só é apagado na API quando o aviso fecha sem a pessoa
 * desfazer (pelo timer fixo do ToastContext, pelo X ou quando outro aviso toma o lugar); o botão some no mesmo
 * instante. Ao sair da tela o que estava esperando é apagado na hora e um erro aparece no aviso; ao fechar o app o
 * pedido vai com keepalive.
 */
export function useExclusaoAdiada({ apagar, aoApagar }: Opcoes) {
  const { notify } = useToast();
  const [ocultos, setOcultos] = useState<ReadonlySet<string>>(new Set());
  const pendentes = useRef(new Set<string>());
  const atuais = useRef({ apagar, aoApagar, notify });
  useEffect(() => {
    atuais.current = { apagar, aoApagar, notify };
  });

  const mostrar = useCallback((id: string) => {
    setOcultos((s) => {
      const novo = new Set(s);
      novo.delete(id);
      return novo;
    });
  }, []);

  /** Apaga se ainda estiver esperando; false se já foi (ou foi desfeito). */
  const tirarDaEspera = (id: string) => pendentes.current.delete(id);

  const executar = useCallback(
    (id: string) => {
      if (!tirarDaEspera(id)) return;
      atuais.current
        .apagar(id)
        .then(() => atuais.current.aoApagar?.())
        .catch((e: unknown) => {
          mostrar(id);
          atuais.current.notify(mensagemDe(e), 'error');
        });
    },
    [mostrar],
  );

  const excluir = useCallback(
    (id: string, mensagem: string) => {
      if (pendentes.current.has(id)) return;
      pendentes.current.add(id);
      setOcultos((s) => new Set(s).add(id));
      atuais.current.notify(mensagem, 'info', {
        rotulo: 'Desfazer',
        aoClicar: () => {
          if (tirarDaEspera(id)) mostrar(id);
          else atuais.current.notify('Já tinha sido excluído; não deu para desfazer.', 'warning');
        },
        aoFechar: () => executar(id),
      });
    },
    [executar, mostrar],
  );

  useEffect(() => {
    const lista = pendentes.current;
    const apagarTodos = (config?: AxiosRequestConfig) => {
      for (const id of [...lista]) {
        lista.delete(id);
        void atuais.current.apagar(id, config).catch((e: unknown) => atuais.current.notify(mensagemDe(e), 'error'));
      }
    };
    const aoFecharApp = () => apagarTodos(SOBREVIVE_A_SAIDA);
    window.addEventListener('pagehide', aoFecharApp);
    return () => {
      window.removeEventListener('pagehide', aoFecharApp);
      apagarTodos();
    };
  }, []);

  const esquecerApagados = useCallback(() => setOcultos(new Set(pendentes.current)), []);

  return { ocultos, excluir, esquecerApagados };
}
