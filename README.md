# Casa

Front da casa: gestão do cartão de crédito, orçamento mensal (contas fixas + cartão + renda),
geração de energia solar e cadastro de pessoas. Consome a [`casa-api`](../casa-api).

- **Stack:** React 19 · TypeScript 6 · Vite 8 · MUI 9 · React Router 7 · Recharts 3 · axios · jsPDF
- **Node:** 26 (o mesmo da imagem Docker)
- **Porta:** 3000

## Sumário

- [Telas](#telas)
- [Rodando](#rodando)
- [Configuração](#configuração)
- [Scripts](#scripts)
- [Deploy (Docker + nginx)](#deploy-docker--nginx)
- [Arquitetura](#arquitetura)
- [Integração com a API](#integração-com-a-api)
- [Convenções](#convenções)

## Telas

| Rota                 | Tela                         | O que mostra                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| -------------------- | ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/login`             | Login                        | E-mail e senha; a sessão fica salva no navegador até o token expirar ou a senha mudar, e as abas abertas acompanham quem entra e quem sai                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `/`                  | Dashboard                    | Câmbio (dólar/euro), valor do carro (FIPE atual e histórico), potência e geração solar                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `/gestao-cartao`     | Gestão de Cartão             | Gastos do mês por pessoa/cartão, gráficos (categoria, cartão, dia da semana, maiores gastos), próximos 12 meses, cadastro/edição/cancelamento de parcelas, exportação em PDF                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `/gestao-financeira` | Gestão Financeira            | Contas fixas, financiamentos e cartão juntos, por pessoa ou da casa toda (só o administrador, com renda, gastos e sobra de cada um): regra 50/30/20 sobre a renda, com cada categoria classificada como essencial ou estilo de vida, evolução de 12 meses, previsão de custo e sobra                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `/energia`           | Energia Solar                | Geração dos painéis por dia, mês e ano, com a situação do sistema no topo (inversor parado, dia sem geração, rendimento baixo, medidores discordando; também no sino), o mês e o dia em andamento indicados, a economia pela tarifa (no mês, com previsão e comparação com o ano passado, no ano e desde a instalação) e o retorno do sistema, com o custo e a data da instalação informados num diálogo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `/ar-condicionado`   | Ar-condicionado (só admin)   | Cada ar agora (modo, há quanto tempo está ligado, ambiente, ajustado, potência, consumo e custo de hoje e esforço do compressor pela potência), desligar sozinho em 1, 2, 4 ou 8 h (quem desliga é a API, com o app fechado), limite de horas ligado por ar, alertas (compressor no máximo há 1 h, ajuste abaixo de 24 °C, sem conexão há 15 min, sem leitura, não desligou na hora, ligado além do limite), aviso de medição faltando no consumo, previsão do mês, média comparada com o período anterior, consumo com sol, temperatura do dia com as faixas no máximo, horas ligado por dia e % ligado por hora. Leituras do Home Assistant a cada minuto (`/v1/ar-condicionado`)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `/agenda`            | Agenda                       | Compromissos de cada pessoa junto das contas, faturas, datas das crianças, cuidados dos carros e eventos do Google, em mês, semana ou programação; a legenda esconde ou mostra cada tipo (fica no endereço, `?ocultar=`), e a programação de hoje começa com os compromissos dos últimos 30 dias que ficaram sem marcar como feitos; no que se repete, dá para excluir só uma data; ao marcar com hora, avisa se há compromisso, consulta ou evento do Google a menos de 1 h; alertas no Telegram e aviso (na tela e no sino) quando o Google fica mais de 3 h sem sincronizar                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `/crescimento`       | Crescimento                  | Crianças da família: início (aviso de mêsversário, medidas, agenda, fotos), álbum (mêsversários, primeiras vezes, momentos especiais, cartão para compartilhar), diário, curvas da OMS (cada medida abre a sua, com o percentil explicado), marcos (a fase que já passou pode ser marcada de uma vez), consultas (marcar, dizer se aconteceu e o que levar), vacinas (calendário do SUS de 2026 até 6 anos, com a próxima no topo e a data empurrada quando a dose anterior atrasa; o sino avisa 7 dias antes) e exames (PDF ou imagem, vistos só pela família). Sem IA, por regra da família. Tela em `src/views/Crescimento`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `/pessoa`            | Pessoas (só admin)           | Quem tem compras no sistema e quem pode entrar (senha, papel, ativo). A própria senha muda em Trocar minha senha, no menu das iniciais                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `/servidor`          | Saúde do Servidor (só admin) | Abas Visão geral, Internet, Discos, Ventilação, Processos, Sistema e Histórico. CPU, memória, temperaturas, discos e rede ao vivo (a cada 15 s); histórico de um dia a cada 5 min e estatísticas dos últimos 30 dias (`/v1/servidor/*`, uma amostra por minuto no MariaDB). **Internet:** ping, perda, DNS, IP público e testes de velocidade, dos timers `casa-monitor-internet` e `casa-monitor-velocidade` do host. **Ventilação:** tomada das ventoinhas e temperaturas, gravadas a cada minuto pelo Home Assistant em `POST /v1/servidor/ventilacao` (com `X-API-KEY`). **Discos:** disco que caiu, lista que não deu para conferir e disco que enche em até 60 dias aparecem no topo da Visão geral e da aba Discos; o último também no sino. Com o monitor ou o Home Assistant parado, a tela diz que não há leitura em vez de mostrar o valor antigo como atual. O botão Atualizar agora relê também a aba aberta                                                                                                                                                                                                                                                                                                          |
| `/passagens`         | Passagens (só admin)         | Rotas do robô de passagens: cadastro (datas fixas ou período flexível, com quantas combinações gera e quantas o robô busca por rodada; passageiros, escalas, preço-alvo em reais inteiros), pausar/retomar e remover; o melhor preço de agora usa só preço recente e diz há quanto tempo foi visto; média de 30 dias do par de aeroportos, a partir de 10 buscas; cada rota diz se vale comprar agora (no alvo, perto do menor, bom, normal, caro, preço estável ou ainda sem base, com menos de 7 dias de preços), comparando com o melhor preço de cada dia dos últimos 30 dias; no período flexível, as melhores datas de ida; gráfico com o melhor preço da rota e, a pedido, a comparação dos trechos; tabela por trecho e alertas enviados; "Comprei", no menu da rota ou na linha do trecho, registra o valor pago, o trecho, as datas e a companhia, pausa a rota e, se a pessoa quiser, põe a viagem na Agenda dela; a lista "Compradas" compara o valor pago com a média do trecho no dia da compra e permite editar ou desfazer; rota com todas as datas passadas vai para "Rotas com as datas vencidas"; aviso (na tela e no sino) quando o robô está parado ou não acha preços novos. API `/v1/passagens` do casa-api |
| `/precos`            | Preços (só admin)            | Produtos do robô de preços: cadastro, pausar/retomar e excluir; o melhor preço de agora usa só preço recente e diz há quanto tempo foi visto; cada produto com preço recente diz se vale comprar agora, com a mesma regra de Passagens; gráfico, melhor oferta de cada fonte (com o cashback) e alertas enviados; "Não é este produto" proíbe uma palavra e apaga os anúncios errados do histórico; ao editar, o menor preço de 90 dias aparece como sugestão de alvo, a partir de 7 dias com preço, e só entra no campo quando a pessoa toca; "Comprei", no menu do produto ou da oferta, registra o valor pago (no Inter Shop, o cheio), a loja e o dia, e pausa o produto, ou deixa o robô buscando até 7 dias depois da compra, com aviso no sino se ficar mais barato que o pago; a lista de comprados compara com a média da época e deixa editar e desfazer. API `/v1/precos` do casa-api                                                                                                                                                                                                                                                                                                                                   |

Todas as rotas, menos `/login`, exigem sessão. As telas carregam sob demanda (`React.lazy`).

**Aba Pi-hole** (`/servidor?aba=pihole`): consultas e bloqueios das 24 h com gráfico; ligar, desligar (com confirmação) ou pausar o
bloqueio, atualizar as listas e reiniciar o DNS; mais consultados e bloqueados, com atalhos para bloquear ou permitir
um domínio; registro de consultas com filtros; domínios permitidos e bloqueados; listas de bloqueio; aparelhos da rede;
versões e avisos. Consome `/v1/servidor/pihole/*` (a casa-api fala com o Pi-hole).

**App no celular (PWA):** `public/manifest.webmanifest`, ícones em `public/` e `public/sw.js`. O service worker só
guarda a casca do app (HTML e `/assets`); nada de `/casa-api` passa por ele. No celular: abrir o site e "Adicionar à
tela de início". Ao mudar a lógica do `sw.js`, suba `CACHE`.

**Ícones do app:** os PNGs têm o Tijolo, desenhado em `public/favicon.svg`. Para gerar de novo (depois de mudar o
desenho), rode `docker run --rm -v "$PWD":/app -w /app mcr.microsoft.com/playwright:v<versão do @playwright/test>-noble
node scripts/icones/gerar.mjs` e suba o `?v=` dos ícones no manifesto e no `index.html`.

## Rodando

### Desenvolvimento

```bash
npm ci
npm run dev        # http://localhost:3000
```

Crie um `.env.local` apontando para a API:

```properties
VITE_API_BASE_URL=http://localhost:8080/casa-api/
```

### Sem Node instalado na máquina

O servidor não tem Node; rode os comandos dentro da imagem oficial, usando o projeto montado:

```bash
docker run --rm -v "$PWD":/app -w /app node:26-slim npm run check
```

Use a imagem `node:26-slim` (Debian, glibc), não a `-alpine`, para que os binários nativos do `node_modules`
sirvam também fora do container. É a mesma imagem dos testes do commit, do e2e e do `Dockerfile`: fica uma imagem
do node só no disco.

## Configuração

| Variável            | Uso                                                                                                                         |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL` | Base das chamadas à API. Em produção é `/casa-api/` (relativo, passa pelo nginx); em desenvolvimento, a URL completa da API |

É lida **no build** (`import.meta.env`). Para mudar em produção, é preciso refazer a imagem.

## Scripts

| Comando                           | O que faz                                                                                                                |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `npm run dev`                     | Servidor de desenvolvimento (Vite) na porta 3000                                                                         |
| `npm run build`                   | Build de produção em `dist/`                                                                                             |
| `npm run preview`                 | Serve o build localmente                                                                                                 |
| `npm run typecheck`               | `tsc --noEmit`                                                                                                           |
| `npm run lint` / `lint:fix`       | ESLint                                                                                                                   |
| `npm run format` / `format:check` | Prettier                                                                                                                 |
| `npm run check`                   | sem-ia, mapa e marcas do e2e + typecheck, lint e format:check em paralelo (rode antes de commitar; o teste é `npm test`) |
| `npm run sem-ia`                  | Falha se o código, as páginas, o nginx ou as dependências citarem um serviço de IA (dados pessoais nunca vão para IA)    |
| `npm run test`                    | Testes de unidade (Vitest) de `src` e `scripts`, no fuso de São Paulo                                                    |
| `npm run e2e`                     | Testes de ponta a ponta (Playwright), ver abaixo                                                                         |

### Testes E2E

`npm run e2e` (ou `bash e2e/rodar.sh [arquivos de teste]`) sobe numa rede Docker isolada um PostgreSQL com a
estrutura do banco, um MariaDB vazio, a casa-api e o site gerado do código atual, e roda os testes de `e2e/testes`
no navegador (celular e computador). Apaga tudo no fim e não toca nos bancos de produção. Precisa de:

- Docker e a imagem local `casa-api` (`docker compose build` no casa-api);
- `CASA_API_DIR`: pasta do casa-api, de onde vêm `src/test/resources/e2e/{estrutura,dados}.sql` (padrão
  `/opt/projetos/casa-api`).

Opcionais: `E2E_NODE_MODULES` (pasta do `node_modules`, padrão o do projeto) e `E2E_MANTER=1` (não apaga os
containers no fim, para investigar; o script mostra o comando para apagar).

O hook pre-commit roda esses testes antes de cada commit, mas só os das áreas mudadas: o mapa `e2e/areas.txt` liga cada
pasta do código aos testes que a cobrem. Mudou só texto ou teste de unidade, não roda e2e; mudou algo central (rotas,
API, configuração, nginx, dependências) ou um arquivo fora do mapa, roda todos. Ao criar uma tela ou um teste novo,
acrescente a linha no mapa (o `npm run check` acusa teste fora do mapa). `E2E_COMPLETO=1 git commit ...` força todos.
No commit (`E2E_RAPIDO=1`), o celular roda todos os testes escolhidos e o computador só os marcados com
`{ tag: '@computador' }`, que são os que mudam nesse formato (o `npm run check` acusa quem esqueceu a marca). Antes de
cada deploy, rode uma vez o `npm run e2e` completo, que cobre o que o mapa e a marca deixaram de fora.

Teste que falha reprova a rodada e é repetido uma vez com a gravação do passo a passo: as capturas da falha ficam em
`e2e/.saida/resultados` e o `trace.zip` em `e2e/.saida/repeticao` (no commit, em `.git/testes/e2e-falha`). O
`entrar` pega a sessão na API de teste e não abre tela nenhuma; quem testa o Início usa `entrarNoInicio`, e quem testa o
próprio login usa `entrarPelaTela`. As animações ficam desligadas nos testes (`reducedMotion`).

Os testes rodam em paralelo (4 workers, celular e computador ao mesmo tempo) no mesmo banco de teste, então um teste
que grava dados que outro confere usa dados só dele (nome com `unico()`, mês que ninguém mais usa) ou roda só no
computador. Pagar a fatura de março (`cartoes.spec.ts`), a de abril (`sino-pagamento.spec.ts`) e os avisos das contas
que vencem hoje no Início (`inicio-contas.spec.ts`) rodam só no computador. Para contas e atrasos próprios do teste, use
`contasDeTeste.ts`, que cria uma pessoa por teste e roda também no celular.
Rodando duas rodadas ao mesmo tempo, elas se atrapalham, porque o `e2e/.saida` é o mesmo.

A limpeza roda no fim, com sucesso ou falha, e também com Ctrl+C, `timeout` ou o terminal fechado. Os containers e a
rede levam o rótulo `casa-e2e` com a hora de início, e cada rodada apaga as que ficaram para trás há mais de 2 h
(`E2E_MANTER=1` esquecido, `kill -9`, reboot); `E2E_VELHA_SEGUNDOS` muda esse tempo (padrão `7200`).

## Deploy (Docker + nginx)

```bash
docker compose up -d --build casa
```

- O `Dockerfile` faz o build com `node:26-slim` (passando `VITE_API_BASE_URL=/casa-api/`, com cache do npm entre builds) e serve o
  `dist/` com `nginx:1.30-alpine` na porta 3000.
- `nginx.conf`:
  - Faz fallback de SPA para `index.html`, sem cache no HTML e com cache de 1 ano nos assets com hash.
  - Aplica cabeçalhos de segurança (CSP, X-Frame-Options etc.) e gzip.
  - Faz **proxy de `/casa-api/` para `http://casa-api:8080`** pela rede Docker `casa-network`. Assim
    o navegador fala só com a porta 3000, sem CORS, e o Swagger da API também fica em
    `/casa-api/swagger-ui.html`.
- Quando uma mudança mexe na API e no front ao mesmo tempo, **faça o deploy da API primeiro**.

## Arquitetura

```
src/
├── index.tsx / App.tsx   # Providers globais, rotas e proteção por login
├── views/                # Uma pasta por tela (Home, GestaoCartao, GestaoFinanceira, Energia, Pessoa, Servidor, Login)
├── components/
│   ├── Layout/           # Menu lateral/inferior, cabeçalho, menu do usuário
│   ├── ui/               # Componentes genéricos (KpiCard, DataTable, Modal, PageHeader…)
│   ├── charts/           # Tema e componentes de gráfico
│   └── financas/         # Extrato de parcelas (Gestão de Cartão e Financiamentos)
├── contexts/             # Estado por tela (GestaoCartao, GestaoFinanceira, Energia) e global (Auth, Pessoa, Toast)
├── services/             # Chamadas à API (axios) agrupadas por domínio
├── lib/financas/         # Cálculos puros: análise do cartão, projeções, visão mensal, parcelas
├── lib/pdf/              # Relatório de gastos do cartão (jsPDF)
├── hooks/                # Filtros de compra, dados externos (câmbio/FIPE)
├── config/urls.ts        # Todas as URLs da API num lugar só
├── styles/               # Tema MUI, tokens e cores
├── types/                # Tipos das respostas da API
└── utils/format.ts       # Moeda, datas, percentuais
```

- **Onde fica cada arquivo:** tela e o que só ela usa em `views/<Área>/` (o modal e a tabela de transações em
  `views/GestaoCartao/Transacoes`); componente usado por mais de uma área em `components/`; chamada HTTP em
  `services/`; tipos da API em `types/`; regra pura em `.ts` (`lib/`, `utils/` ou ao lado da tela, se só ela usa).
- **Regra de negócio fica em `lib/`**, como funções puras sem React. Assim dá para testar e reaproveitar,
  e as views só montam a tela.
- **Cada tela grande tem um context** (`GestaoCartaoContext`, `GestaoFinanceiraContext`) que busca os
  dados uma vez e expõe o resultado já calculado para os componentes da tela.

## Integração com a API

- `services/api.ts` cria a instância do axios com `VITE_API_BASE_URL` e envia o token salvo como
  `Authorization: Bearer`. Se uma resposta vier 401, dispara o evento de sessão expirada e o app volta
  para o login.
- A sessão (token + usuário) fica no `localStorage` (`services/sessao.ts`). As abas do mesmo navegador usam a mesma
  sessão: a recusa (401) de um token que já foi substituído não encerra o login novo.
- **Trocar minha senha** (menu das iniciais, `POST /v1/auth/senha`) encerra a sessão nos outros aparelhos e guarda o
  token novo neste.
- Erros da API vêm como `{ "mensagem": "..." }`; `apiErrorMessage` extrai o texto para mostrar ao usuário.
- **Contrato completo da API:** Swagger em `/casa-api/swagger-ui.html`.
- **Gestão de Cartão:** cada busca faz 2 chamadas, `GET /v1/compras/parcelas?de&ate` (3 meses antes até
  12 depois, separados por mês no front) e `GET /v1/compras?pessoa&cartao`. Com o filtro de última
  parcela, faz uma terceira. Evite voltar a buscar mês a mês.
- Câmbio (AwesomeAPI) é chamado direto do navegador; o valor e o histórico da FIPE vêm da API (`/v1/veiculos`), que consulta a tabela.

## Convenções

- Textos da interface e nomes de domínio em português; código segue o mesmo vocabulário (compra,
  parcela, conta, lançamento, competência).
- Toda URL nova vai em `config/urls.ts`; toda chamada nova, num service de `services/`.
- Formatação com Prettier e lint com ESLint (`npm run check` precisa passar).

## Histórico de versões

Cada commit gera uma versão (major.minor.patch). A mais recente fica no topo.

### 2.48.0 — 26/12/2026

A tela Servidor passa a avisar quando um disco cai ou está perto de encher, e deixa de mostrar como atual ou sem problemas o que não foi lido ou verificado há pouco.

- Novos avisos de disco nas abas Visão geral e Discos: disco fora do ar, discos do host não conferidos e disco que enche em até 60 dias, com o crescimento por dia; "todos saudáveis" só aparece com todos os discos no lugar e conferidos.
- Novo aviso "Disco enchendo no servidor" no sino, que abre a aba Discos; usa o endpoint GET /v1/servidor/discos/previsao.
- API do servidor precisa estar atualizada: além da previsão, a tela usa os campos novos discosForaDoAr e discosConferidos em /v1/servidor/agora e hdTemperaturaMax no resumo dos dias.
- Corrigido o sino, em que um alerta do servidor escondia os outros problemas: monitor parado, backup que falhou e atualizações de segurança agora aparecem junto, sem repetir o que já está nos alertas; também avisa quando a verificação dos alertas para.
- Aba Sistema mostra "Sem verificação recente" no lugar de "Nenhum problema" quando os alertas não são verificados há mais de 45 minutos; falha ao ler os eventos, ali e na aba Internet, aparece com "Tentar de novo".
- Aba Ventilação avisa quando o Home Assistant para de mandar leitura e não mostra mais temperatura, ventoinhas e controle antigos como atuais; nela e na Internet, a resposta atrasada de um dia não aparece mais no dia escolhido depois.
- Pico de temperatura dos discos separa o HD mais quente no gráfico, e a cor na tabela de dias respeita o limite de cada tipo, sem marcar em vermelho um NVMe dentro do normal.
- Desligar o bloqueio do Pi-hole sem prazo agora pede confirmação e mostra ali mesmo o erro, se houver; novos testes unitários e e2e (servidor.spec.ts) cobrem as mudanças.

### 2.47.0 — 26/12/2026

Cada pessoa pode trocar a própria senha pelo menu da conta, e as abas abertas acompanham quem entrou ou saiu do sistema no mesmo navegador.

- Nova opção "Trocar minha senha" no menu da conta: pede a senha atual e a nova duas vezes, permite mostrar as senhas e avisa quando a nova é igual à atual, longa demais ou diferente da repetida.
- Troca de senha mantém este aparelho conectado e exige novo login nos outros; usa o endpoint POST /v1/auth/senha, que precisa estar disponível na API do servidor.
- Cadastro de Pessoas sem o campo de senha ao editar a si mesmo: no lugar, a orientação para usar "Trocar minha senha"; a senha das outras pessoas continua editável ali.
- Abas abertas passam a acompanhar a saída e a entrada feitas em outra aba, na hora ou ao voltar para a aba, sem mostrar "Sua sessão expirou" quando a pessoa apenas saiu.
- Corrigida a interferência de um login antigo no mais novo: resposta ou recusa atrasada da API e prazo vencido em uma aba não derrubam nem alteram o login atual.
- Corrigido o botão de assunto na barra do celular, que depois da troca de pessoa podia abrir uma tela à qual ela não tem acesso; agora abre a primeira tela disponível para ela.
- Novos testes unitários e e2e (sessao.spec.ts) para a troca de senha, as sessões em várias abas e a navegação no celular.

### 2.46.0 — 26/12/2026

Preços agora registra o que foi comprado, compara o valor pago com a média da época e pode vigiar o produto por 7 dias para avisar se ficar mais barato.

- Nova ação "Comprei" no menu do produto e de cada oferta em Preços, com valor pago, loja e data; o valor e a loja já vêm preenchidos quando o preço é recente, e com cashback vale o preço cheio pago na hora.
- Opção "Vigiar por 7 dias depois da compra": o robô continua buscando o produto até o fim do prazo; sem ela, o produto fica pausado.
- Aviso no sino quando um produto vigiado aparece mais barato que o valor pago; durante a vigia, ele substitui os avisos de preço-alvo e de queda desse produto.
- Cartão do produto vigiado mostra por quanto foi comprado, até quando vai a vigia e quanto está mais barato agora, se for o caso.
- Nova lista "Comprados" em Preços, com loja, valor pago, comparação com a média da época e data, e as ações "Editar" e "Desfazer compra"; as compras continuam na lista mesmo se o produto for excluído.
- Falha ao carregar os comprados não esconde os preços: a tela mostra o erro e permite tentar de novo.
- Integração com os endpoints GET e POST /v1/precos/compras e PUT e DELETE /v1/precos/compras/{id}, que precisam estar disponíveis na API do servidor.
- Conferência do valor pago e comparação com a média da época passam a ser compartilhadas entre Passagens e Preços, com novos testes unitários e e2e das compras.

### 2.45.1 — 26/12/2026

Na Gestão Financeira, as abas e as contas só aparecem quando não vão mais mudar de lugar, evitando toque no item errado enquanto a tela carrega.

- Corrigido o deslocamento das abas e da lista de contas na Gestão Financeira: elas ficam ocultas, com o espaço reservado, até a tela saber se há contas atrasadas a mostrar acima delas
- Na visão da casa, abas e conteúdo também esperam os dados do mês, que podem trazer o aviso de pessoas sem renda informada, inclusive ao trocar de mês
- Abas continuam disponíveis quando a leitura das pessoas ou dos atrasados falha e quando não há ninguém cadastrado
- Novos testes e2e com respostas da API seguradas de propósito, cobrindo a espera por atrasados, pessoas e mês da casa, a troca de pessoa e de mês e os casos de falha

### 2.45.0 — 25/12/2026

A tela de Preços passa a dizer se vale comprar cada produto agora e sugere o menor preço de 90 dias como preço-alvo.

- Nova resposta "Vale comprar agora?" no cartão de cada produto em Preços, com a mesma classificação já usada em Passagens (No alvo, Bom, Caro, Ainda sem base para dizer…) e a faixa do melhor preço do dia em 30 dias
- Resposta exibida só quando há preço recente; com menos de 7 dias com preço, e fora do alvo, o cartão informa quantos dias já tem para comparar
- Sugestão "Menor em 90 dias" no formulário de edição do produto, com o botão "Usar como alvo": o preço-alvo só muda quando a pessoa toca, e o valor não é sugerido se ficar igual ou abaixo do "Ignorar abaixo de"
- Campos `trintaDias` e `noventaDias` do resumo de GET /v1/precos passam a ser usados pela tela, e a API precisa enviá-los para a comparação e a sugestão aparecerem
- Corrigida a comparação de preços com centavos nos limites exatos de cada faixa, também em Passagens
- Regra e componente da resposta unificados entre Passagens e Preços (`src/lib/valeComprar.ts` e `ValeComprar`), mantendo em Passagens a contagem de dias para a primeira ida
- Testes unitários e e2e novos para a resposta por produto, os limites com centavos e a sugestão de alvo

### 2.44.0 — 25/12/2026

A tela de Preços permite tirar do histórico os anúncios que não são do produto, mostra o cashback das ofertas e deixa de tratar preço antigo como se fosse o de agora.

- Nova ação "Não é este produto" nas ofertas por fonte e "O menor já visto não é este produto" no menu do produto: escolhe-se uma palavra do anúncio errado, confere-se o que sai e a palavra vira proibida, apagando do histórico os preços e alertas desses anúncios (não dá para desfazer).
- Cashback nas ofertas: a tabela por fonte, o preço de agora e o menor já visto mostram quanto se paga na hora e o percentual que volta; Inter Shop incluído nos textos sobre onde o robô busca.
- Preço de agora com há quanto tempo foi visto; quando não é recente, o cartão mostra "sem preço recente" com o último valor e a data, e o produto sai dos destaques.
- Aviso no cartão quando o robô procura o produto e não acha, com quantas vezes seguidas e a sugestão de conferir as palavras obrigatórias e o preço mínimo.
- Média de 30 dias ainda indisponível agora diz quantas buscas já contam e quantas são necessárias ("ainda sem média: 2 de 8 buscas").
- Avisos de preço no sino e no Início mostram o preço e a loja de agora, somem quando o preço passa do avisado ou deixa de ser recente e abrem a tela direto no cartão do produto (/precos?produto=ID).
- Pausar e retomar um produto passa a enviar só essa mudança, sem regravar o cadastro inteiro.
- Requer a casa-api com PUT /v1/precos/produtos/{id}/ativo, GET /v1/precos/produtos/{id}/palavras-do-anuncio, POST /v1/precos/produtos/{id}/palavras-proibidas e os campos novos de GET /v1/precos (recente, cashback, falhasSeguidas, buscasDaMedia e minimoDaMedia).

### 2.43.0 — 25/12/2026

Em Passagens, agora dá para registrar a passagem comprada com "Comprei", que pausa a rota, põe a viagem na Agenda e mostra se o valor pago ficou abaixo ou acima da média da época.

- Nova ação "Comprei" no menu de cada rota (inclusive pausadas e vencidas) e em cada trecho da tabela de preços, com trecho, datas, companhia e valor já preenchidos quando há preço de agora
- Registro da compra pausa a rota e, se a opção "Pôr na minha Agenda" estiver marcada, cria o compromisso da viagem; a tela avisa quando só a parte da Agenda falha
- Nova seção "Compradas" com rota, trecho, datas, companhia, valor pago, dia da compra e a comparação com a média da época
- Edição da compra e opção "Desfazer compra", que pode tirar também o compromisso da Agenda de quem comprou; a rota não volta a ser buscada sozinha
- Validação do formulário: valor de 0,01 a 1.000.000, volta não anterior à ida, datas completas e destino diferente da origem
- Falha ao carregar as compradas não esconde os preços: aparece um aviso próprio com "Tentar de novo"
- Tela passa a usar os endpoints /v1/passagens/compras (GET e POST) e /v1/passagens/compras/{id} (PUT e DELETE), que precisam estar disponíveis na API
- Testes unitários e e2e do registro, edição, desfazer, comparação com a média e falhas da Agenda

### 2.42.1 — 24/12/2026

O sino de alertas agora abre mesmo quando os alertas terminam de carregar no meio do toque.

- Corrigido o sino do topo, que podia ignorar o toque quando os alertas chegavam entre apertar e soltar o botão
- Novo teste e2e do sino que simula a chegada dos alertas de passagens durante o clique e confere se o painel Alertas abre

### 2.42.0 — 24/12/2026

A tela de Passagens passa a dizer se vale comprar agora, mostra as datas mais baratas das rotas com período flexível e simplifica o gráfico de preços.

- Nova resposta "Vale comprar agora?" em cada rota com preço atual: No alvo, Perto do menor, Bom, Normal, Caro, Preço estável ou Ainda sem base para dizer (menos de 7 dias com preço).
- Frase ao lado da resposta com o preço de agora, a faixa do melhor preço do dia em 30 dias e quantos dias faltam para a primeira ida.
- Nova seção "Melhores datas" nas rotas com período flexível: menor preço recente de cada ida, com as 12 mais baratas em ordem de data, selo "mais barata" para as que ficam até 5% acima da menor e botão para ver todas.
- Detalhe do voo ao tocar numa data: trecho, preço, ida e volta, duração da viagem, companhia, escalas, quando foi visto e link "Ver o voo".
- Gráfico de histórico agora começa com uma linha só, "Melhor preço da rota", e a dica mostra qual trecho tinha aquele preço.
- Novo botão "Comparar trechos" no gráfico, para rotas com mais de um trecho, que mostra uma linha para cada um dos cinco mais baratos.
- Novos campos lidos da API em cada rota: `primeiraIda`, `trintaDias` (menor, maior, média e dias) e `validadeMinutos`; a API precisa enviá-los.
- Novos testes unitários e e2e para a resposta de preço, as melhores datas e o gráfico.

### 2.41.0 — 24/12/2026

A tela de Passagens e o sino deixam de tratar preço antigo como o de agora, separam as rotas com datas vencidas e avisam quando o robô roda sem achar preços.

- Preço antigo não conta mais como o de agora em Passagens: o cartão e a tabela mostram "sem preço recente" e há quanto tempo o preço foi visto, e os trechos sem preço recente ficam no fim da tabela
- Média de 30 dias de cada trecho no lugar da média geral da rota, com "ainda sem média" enquanto faltam buscas; o destaque de queda compara cada trecho com a própria média
- Nova lista "Rotas com as datas vencidas", separada das monitoradas e das pausadas, em que a rota só pode ser editada ou removida
- Novo aviso, na tela e no sino, quando o robô de passagens está rodando mas não acha preços, com a data desde quando isso acontece
- Avisos de passagem no sino com o preço de agora em vez do preço do alerta, um por rota monitorada e com a oferta mais barata; tocar abre a tela no cartão da rota (`/passagens?rota=`)
- Novo campo "O preço inclui" na ficha da rota, com o total de passageiros e o que fica de fora, como a taxa do bebê de colo
- Formulário de rota mostra quantas combinações o período flexível gera e quantas o robô busca por rodada, e avisa na edição que mudar passageiros ou escalas recomeça os preços da rota na tela
- Pausar e retomar rota pelo endpoint PUT /v1/passagens/rotas/{id}/ativa; a API do servidor precisa ter esse endpoint e os campos novos de GET /v1/passagens (`vencida`, `recente`, `buscasDaMedia`, `precoAgora`, `semPrecoDesde`, `buscasPorRodada` e `minimoDaMedia`)

### 2.40.0 — 24/12/2026

A Agenda permite excluir só uma data de um compromisso que se repete e avisa quando o horário escolhido fica perto de outro compromisso.

- Nova janela "O que excluir?" ao excluir um compromisso que se repete, com as opções "Só esta data" e "Todas as datas"; nos dois casos dá para desfazer
- Exclusão de uma única data feita pelo endpoint DELETE /v1/agenda/compromissos/{id}/datas/{data}, que precisa estar disponível na API do servidor; se falhar, a data volta para a tela com a mensagem de erro
- Novo aviso no formulário de compromisso quando já existe compromisso, consulta ou evento do Google começando a menos de 1 hora do horário escolhido, com o nome e a hora de cada um; o aviso não impede salvar
- Conferência de horário só para compromissos com hora marcada, sem contar os de vários dias, os já feitos, os que estão sendo excluídos e o próprio compromisso em edição; no que se repete, vale para a primeira data
- Itens já excluídos deixam de ficar escondidos na tela depois de salvar um compromisso, para que uma data pulada reapareça se a API voltar a devolvê-la
- Novos testes unitários dos conflitos de horário e da exclusão por data, novos cenários de ponta a ponta em `agenda-tela` e inclusão do `pihole` nos testes acionados por mudanças em `useExclusaoAdiada`

### 2.39.0 — 24/12/2026

A Agenda mostra o que ficou para trás sem marcar como feito, permite esconder tipos de item pela legenda e deixa claro quando está carregando ou falhou.

- Novo grupo "Ficou para trás" no topo da Programação, com os compromissos próprios em aberto dos últimos 30 dias (os que se repetem não entram), para marcar como feito ou mudar a data
- Legenda da Agenda virou filtro nas três visões: cada tipo pode ser escondido ou mostrado, com a contagem de itens ocultos, o botão "Mostrar tudo" e a escolha guardada no endereço (`ocultar`)
- Aviso do sino de compromissos sem marcar como feito passa a valer por 30 dias (antes 7) e abre a Programação de hoje; o sino também se atualiza ao marcar, criar, editar ou excluir compromissos
- Corrigidos os eventos de vários dias com hora de início: aparecem como dia todo em cada dia, e os detalhes mostram o período e a hora em que começam
- Indicação de carregamento na Agenda, sem "Nada marcado" antes da resposta nem itens do período anterior ao trocar de mês ou semana; se a busca falha sem dados do período, aparece só o erro
- Formulário de compromisso avisa quando a data ou a hora ficou pela metade e não deixa salvar até completar ou apagar
- Corrigida a edição de compromisso que se repete: a tela continua no período que estava aberto, em vez de ir para a primeira data
- Novos testes de ponta a ponta da tela da Agenda (`agenda-tela`) e inclusão da Agenda na verificação de tamanho dos alvos de toque

### 2.38.0 — 24/12/2026

A Agenda e o sino agora avisam quando o Google Agenda para de sincronizar, com o motivo e o atalho para a configuração.

- Nova faixa "Google Agenda parado" no topo da Agenda, com a data da última sincronização, o motivo da falha e o botão "Ver configuração"
- Novo alerta "Google Agenda parado" no sino, que leva à Agenda
- Aviso exibido só com a conta conectada e mais de 3 horas sem sincronizar, ou quando a primeira sincronização falhou; falhas passageiras não avisam
- Situação do Google conferida de novo ao fechar a configuração da agenda (atualizando também o sino) e ao voltar para o app
- Testes unitários da regra do aviso e testes e2e da faixa e do sino (agenda-google)

### 2.37.0 — 24/12/2026

A tela Energia Solar passa a mostrar quanto a geração economizou em reais e quanto do custo do sistema já voltou.

- Novos cartões na Energia Solar: economia do mês, economia do ano, economia desde a instalação e retorno do sistema, estimados pela tarifa informada no Início
- Comparação da economia do mês com o mesmo mês do ano passado e, no mês em andamento, previsão em reais até o fim do mês
- Cartão Retorno com a porcentagem do custo já devolvida e a estimativa de meses que faltam para o sistema se pagar
- Novo diálogo "Custo do sistema solar" para informar, alterar ou apagar quanto o sistema custou e a data da instalação; sem data, a conta começa no primeiro mês com geração
- Avisos na tela quando falta a tarifa ou o custo e quando a economia não pode ser calculada, sem esconder a geração
- Integração com os endpoints /v1/geracao-solar/retorno (leitura) e /v1/geracao-solar/sistema (leitura e gravação), que precisam estar disponíveis na casa-api
- Cálculo da previsão do mês unificado entre o Início e a Energia Solar
- Novos testes unitários e e2e (energia-retorno) para os cartões e o diálogo de custo

### 2.36.0 — 23/12/2026

A Energia Solar passa a dizer se o sistema está funcionando, e os problemas dos painéis ou do inversor também aparecem no sino.

- Nova faixa de situação no topo da Energia Solar: "Tudo funcionando" com a hora da última leitura (dizendo se foi ontem ou em outro dia) ou a lista de alertas com título e detalhe.
- Alertas para inversor sem mandar dados, dia sem geração, painéis rendendo pouco e medidores que discordam; os dois primeiros aparecem como erro e os outros como atenção.
- Alertas da energia solar no sino, só para administradores, com link para a Energia Solar: urgentes para falta de dados ou de geração, em acompanhamento para os demais.
- Uso do endpoint GET `/v1/geracao-solar/saude` da casa-api, que precisa estar disponível no servidor; se a consulta falhar, a tela avisa "Não foi possível conferir o sistema." e continua mostrando a geração.
- Total do mês atual indica até que dia vai ("até hoje, dia 23 · 20 dias com geração"), e a curva de potência de hoje mostra "em andamento" no título.
- Corrigido o singular em "1 dia com geração".
- Novos testes unitários e e2e (`energia-saude`) para a faixa de situação, os avisos no sino e os textos do mês e do dia em andamento.

### 2.35.0 — 23/12/2026

No Crescimento, dá para registrar medidas direto do Início com aviso de número estranho, entender o percentil nas curvas e marcar de uma vez os marcos de uma fase que já passou.

- Novo botão "Registrar medida" no Início do Crescimento, e "Registrar" no aviso de pesagem atrasada, só para quem pode editar.
- Aviso no registro quando peso, altura ou cabeça fogem do esperado em relação à última medida ou aos limites ("73,50 kg está certo?"), sem impedir de salvar.
- Cada medida do Início abre a própria curva, com a medida escolhida guardada na URL (`medida=`), e a aba Curvas explica o percentil em uma frase.
- Corrigida a frase do ganho de peso: agora diz "Perdeu" ou "Manteve o peso" em vez de "Ganhou" com número negativo.
- Novo botão "Já fazia tudo desta fase" nos Marcos, que marca sem data os pendentes de uma fase que já passou; usa o endpoint POST `/marcos/fases/{faixaId}` da casa-api, que precisa estar disponível no servidor.
- Marcar um marco pendente de fase que já passou abre a janela com uma data aproximada sugerida, que considera a correção do prematuro; a data passou a ser obrigatória nessa janela.
- Confirmação antes de desmarcar um marco que tem data ou anotação, dizendo o que será perdido.
- Marcos depois dos 3 anos: a tela aceita não haver fase atual e avisa que a caderneta vai até essa idade.

### 2.34.0 — 23/12/2026

O Crescimento ganha a aba Consultas, para marcar, remarcar e registrar as consultas da criança e reunir o que levar ao profissional.

- Nova aba Consultas no Crescimento: marcar consulta com data, hora e profissional ou local (os dois últimos opcionais), remarcar, desmarcar e registrar no diário; o retorno anotado no diário também aparece nela
- Consulta que passou sem registro gera a pergunta "aconteceu?" na aba Consultas e no Início, com as opções Registrar, Remarcar e Não aconteceu
- Novo quadro "Levar à consulta": medidas que mudaram desde a última consulta, alertas, vacinas pendentes, marcos sem registro e perguntas da família, que podem ser anotadas, marcadas como feitas e apagadas
- Novo registro de consulta no diário pergunta se é a consulta marcada mais próxima e, com Sim, a encerra; excluir um registro com retorno de hoje em diante avisa que o retorno ainda marcado também sai
- Sino mostra a hora da próxima consulta, abre a aba Consultas e pergunta pela consulta que passou sem registro (só para quem pode editar)
- "Vem aí" do Início mostra a hora da consulta e abre a aba Consultas em vez do Diário
- Uso dos endpoints /consultas, /perguntas e /medicoes de cada criança e dos campos horaDaProximaConsulta, consultaSemRegistro e consultaMarcadaId: a API publicada no servidor precisa oferecê-los
- Novos testes unitários e de tela (crescimento-consultas) para marcação, registro, avisos, falhas de carregamento e acesso somente leitura

### 2.33.0 — 23/12/2026

As vacinas do Crescimento mostram qual é a próxima e por que a data mudou, e o sino passa a lembrar das doses antes de atrasarem.

- Nova linha "Próxima: …" no topo da aba Vacinas, com o nome da vacina (ou quantas são) e o dia; o ano só aparece quando falta um ano ou mais.
- Novo aviso azul no sino a partir de 7 dias antes da vacina ("em 7 dias", "amanhã") e, do dia previsto até ela ficar atrasada, "para tomar agora"; o aviso vermelho de atrasadas continua separado.
- Motivo da data na legenda da dose, como "60 dias depois da dose anterior"; a dose que ainda espera a anterior mostra só o motivo, sem data.
- Registro liberado para a dose que espera a anterior, desde que a criança já tenha chegado à idade prevista para ela.
- Dose do calendário marcada como "registrada em Outras vacinas" (caso da gripe) deixa de ter botão próprio e é editada em Outras vacinas.
- Ajustados os textos de prazo: o "Vem aí" do Início mostra o prazo antes do nome da vacina e diz "tomar agora" enquanto ela não está atrasada, e a dose futura não exibe mais a data limite.
- Botões Registrar e Editar identificados com a vacina e a dose para leitores de tela.
- Novos campos `explicacao` e `aguardaAnterior` esperados em cada dose devolvida pela casa-api, e novos testes de tela das vacinas (`crescimento-vacinas`).

### 2.32.1 — 23/12/2026

Corrigida a perda do foco ao marcar a fatura do cartão como paga, e testes de tela mais rápidos, com conferência automática do mapa de testes.

- Corrigido o botão "Marcar como paga"/"Desmarcar pagamento" nas faturas da tela Cartões: enquanto salva, ele mantém o foco do teclado, não grava de novo e o Esc continua fechando a janela
- Novos testes de tela para a fatura: foco e gravação única durante o salvamento, e nova tentativa depois de uma falha
- Testes de tela entram pela API e reaproveitam a sessão, em vez de preencher o login a cada teste; animações reduzidas no navegador de teste
- Nova variável `E2E_RAPIDO=1`: no formato computador, roda só os testes marcados com `@computador`; sem ela, todos rodam nos dois formatos
- Repetição automática só dos testes que falharam em `e2e/rodar.sh`, agora com a gravação do passo a passo (`E2E_TRACE`) apenas nessa repetição; a rodada continua reprovada mesmo se passarem
- Mapa `e2e/areas.txt` ampliado com serviços, tipos, hooks, contextos e avisos, para rodar os testes ligados a cada arquivo alterado
- Novos comandos `npm run areas-e2e` e `npm run formatos-e2e`, incluídos no `npm run check`: acusam erros no mapa de testes e testes sem a marca `@computador`, com testes unitários das regras

### 2.32.0 — 23/12/2026

A tela Carros passa a controlar os cuidados de cada carro (IPVA, licenciamento, seguro, revisão e outros) e a quilometragem, com aviso no sino antes de vencer.

- Nova seção Cuidados no cartão de cada carro: adicionar, alterar e excluir IPVA, licenciamento, seguro, revisão ou outro com nome livre, com destaque "Vencido" ou "Vence logo" e o prazo de cada um
- Botão "Feito" registra o cuidado com a data de hoje e já sugere a próxima data para um ano depois; também aceita ficar sem próxima vez
- Revisão pode vencer por data ou por quilometragem, o que vier primeiro, mostrando quantos km faltam e a data prevista para chegar lá
- Nova seção Quilometragem no cartão: mostra a última registrada, a data e a média de km por mês, com "Atualizar km" (recusa valor menor que o último) e opção de apagar o último registro
- Quilometragem retirada da ficha técnica e da edição do carro: continua no cadastro e depois é atualizada pela seção própria
- Avisos no sino (só para administradores) dos cuidados vencidos, como urgentes, e dos que vencem logo; a lista é atualizada ao mudar algo na tela Carros
- Agenda reconhece o novo tipo "Cuidado do carro", com cor e nome próprios
- Requer a casa-api com os endpoints /v1/veiculos/{id}/cuidados (e /{cuidadoId}/feito) e /v1/veiculos/{id}/quilometragens; com a API antiga a tela abre, mas sem cuidados nem quilometragem

### 2.31.0 — 23/12/2026

O valor FIPE dos carros mostra o período realmente comparado e a perda ou o ganho em reais, avisa quando a consulta está atrasada, e o Início passa a somar todos os carros.

- Indicador "Carros · FIPE" do Início com a soma de todos os carros cadastrados, a quantidade e quantos estão sem valor (antes só considerava o primeiro carro)
- Nova escolha de carro no gráfico "Valor do carro (FIPE)" do Início, quando há mais de um cadastrado
- Variação na tela Carros com o período real no título (ex.: "Variação em 3 meses"), a perda ou o ganho em reais e a média por mês
- Novo aviso no cartão do carro quando o valor guardado está dois meses ou mais atrás do mês atual, indicando consulta à FIPE atrasada
- Novo aviso para carro cadastrado como zero km com 12 meses ou mais de histórico, com o botão "Trocar ano-modelo" que abre a edição
- Corrigido o cálculo da variação, da média mensal e da projeção em 12 meses, que agora usa meses corridos mesmo quando faltam meses no histórico
- Removido do cartão do carro o bloco repetido com os dados da tabela FIPE; o código FIPE passou para a ficha técnica
- Novos testes unitários do histórico FIPE e testes e2e do valor dos carros nas telas Carros e Início

### 2.30.0 — 23/12/2026

O ar-condicionado pode ser programado para desligar sozinho e avisa quando não desliga na hora marcada ou fica ligado por horas demais.

- Novos botões "Desligar em" 1, 2, 4 ou 8 horas no cartão do ar ligado; escolher outro tempo troca a programação
- Horário programado visível no cartão com o tempo que falta ("Desliga às 17:00 (em 2h)") e botão Cancelar, que continua disponível se o ar programado ficar sem conexão
- Nova opção "Avisar se ficar ligado mais de" nos Detalhes do ar, com limites de 4 a 20 horas ou "Não avisar"
- Novos avisos no sino: ar que não desligou na hora programada aparece como urgente, e ar ligado além do limite fica em "Outros avisos"
- Mensagem de erro no próprio cartão quando a programação ou o limite não é gravado, com os botões bloqueados enquanto a API responde
- Integração com os endpoints PUT /v1/ar-condicionado/desligar-em e PUT /v1/ar-condicionado/limite-ligado; exige no servidor uma versão da casa-api que tenha esses endpoints e devolva os campos desligaEm, naoDesligouEm e limiteLigadoHoras
- Testes unitários e e2e da programação, do cancelamento, do limite de horas e dos novos avisos

### 2.29.0 — 23/12/2026

A tela Ar-condicionado ganha o atalho "Este mês", com previsão de gasto do mês, média por dia comparada com o período anterior e quanto do consumo aconteceu com as placas solares gerando.

- Novo atalho "Este mês" no filtro de período; com um mês na tela, as setas "Mês anterior" e "Próximo mês" trocam o mês sem passar do atual
- Novo número "Previsão do mês" em kWh e reais no atalho "Este mês": soma o já medido e completa os dias restantes com a média dos dias completos entre os últimos 7; exige pelo menos 3 deles e informa desde quando há medição se ela começou no meio do mês
- Comparação da "Média por dia" com o mês anterior ou, nos outros períodos, com o mesmo número de dias antes; diferença de até 5% aparece como "Parecida" e só entram os ares com medição nos dois períodos
- Alterado o cálculo da "Média por dia" em kWh: considera só dias completos (até 2 horas sem medição por ar) e deixa hoje de fora; sem nenhum dia completo, usa a média do período
- Novo número "Com sol", com o percentual máximo e os kWh consumidos enquanto as placas geravam; se essa leitura falhar, os demais números continuam na tela
- Integração com o endpoint GET /v1/ar-condicionado/sol da casa-api, que precisa estar disponível no servidor para o número "Com sol" aparecer
- Novos testes unitários e e2e para previsão, comparação da média, consumo com sol, navegação por mês e ar sem medição de energia

### 2.28.0 — 22/12/2026

A tela Ar-condicionado mostra há quanto tempo cada ar está ligado e o custo de hoje, junta vários toques na temperatura em um só comando e avisa quando faltam medições no consumo.

- Nova situação em cada cartão de ar: "Ligado há…", "Desligado há…" ou "Sem conexão há…", com o tempo ligado, o consumo em kWh e o custo de hoje pela tarifa
- Temperatura com resposta imediata: o número muda no toque, o termostato mostra "Enviando..." e vários toques seguidos viram um só comando, enviado 1 segundo depois do último
- Toques durante um envio deixam de ficar bloqueados: só o último valor é mandado depois da resposta; comando recusado volta ao valor da leitura, desligar descarta o ajuste ainda não enviado e sair da tela envia o que estava esperando
- Botões de baixar e subir temperatura desativados nos limites de 16 °C e 30 °C
- Novo aviso "Sem medição por…" no consumo do período, por aparelho, quando faltam 30 minutos ou mais de medição em um dia, porque o consumo real pode ser maior
- Novo alerta de ar sem conexão (SEM_CONEXAO) entre os avisos do sino, e títulos dos alertas de ar usados como vêm da API, sem repetir o nome do aparelho
- Uso dos campos desdeAntes, minutosSemConexao e minutosSemPotencia e dos títulos de alerta já com o nome do ar, que precisam estar disponíveis na API do servidor
- Novos testes unitários da fila de temperatura, da falta de medição e da situação do ar, e e2e dos cartões, dos comandos, do aviso de consumo e do sino

### 2.27.1 — 22/12/2026

A Gestão Financeira não pula mais enquanto os números carregam, e a previsão mostra o total e a sobra também nos meses sem parcela de cartão.

- Corrigido o salto da tela no painel "Indicadores do mês": os valores e rodapés reservam o mesmo espaço durante o carregamento e depois que os números chegam
- Corrigido o campo "Renda líquida do mês", que mudava de altura quando aparecia o aviso "Do cadastro" ou "Mesma do mês anterior"
- Corrigido o gráfico "Custo e sobra previstos": o total e a sobra agora aparecem em cima da barra também nos meses sem parcela de cartão
- Novos testes: e2e da altura estável do painel (com e sem renda, com média do cartão e com renda do cadastro) e da previsão sem parcelas, e unitário da escolha da barra que recebe o rótulo

### 2.27.0 — 22/12/2026

A Gestão Financeira ganha a visão da casa, que soma as finanças de todas as pessoas, e a regra 50/30/20 passa a seguir a classificação de cada categoria.

- Nova opção "Casa (todos)" no filtro Pessoa da Gestão Financeira (`pessoa=casa` no endereço), para administradores quando há mais de uma pessoa: soma renda, contas, cartão, atrasados e previsão de 12 meses de todos.
- Contas, faturas, financiamentos e atrasados mostram de quem são na visão da casa, com uma única fatura por cartão mesmo quando mais de uma pessoa o usa.
- Novo quadro "Por pessoa" na aba Análise da visão da casa, com renda, gastos e sobra de cada um e atalho para o mês da pessoa.
- Campo "Renda da casa" somente leitura, com a soma de todos, e aviso de quem tem gasto e está sem renda informada.
- Erro com opção de tentar de novo quando os dados do mês de alguém não carregam na visão da casa, em vez de uma soma incompleta.
- Nova janela "Ajustar categorias" no Equilíbrio do orçamento, para administradores: cada categoria pode ser Essencial, Estilo de vida ou Sem classificação, e a escolha vale para todas as pessoas, nas contas e no cartão.
- Regra 50/30/20 calculada pela classificação das categorias; as sem classificação seguem como antes (contas em essenciais, cartão em estilo de vida), com o valor delas indicado na tela. Usa os endpoints GET `/v1/categorias` e PUT `/v1/categorias/{id}/grupo` da API.
- "Para onde vai o dinheiro" agora distribui as compras do cartão nas categorias delas, somadas às contas, no lugar do grupo único "Cartão de crédito".

### 2.26.0 — 22/12/2026

Cada cartão da tela Cartões agora mostra a fatura em aberto, com valor e situação do vencimento, e abre direto nela.

- Nova informação da fatura em aberto em cada cartão da tela Cartões: mês, valor total e situação ("Vence 05/01", "Vence hoje", "Atrasada: 21/12" ou "Sem vencimento"), ou "Nenhuma fatura em aberto"
- Janela de faturas aberta já na fatura mostrada no cartão, em vez de sempre partir do mês atual
- Cartão atualizado ao marcar ou desmarcar o pagamento da fatura, passando para a seguinte ou voltando para a anterior
- Uso do endpoint GET /v1/cartoes/faturas-em-aberto, que precisa estar disponível na API do servidor
- Aviso com opção de tentar de novo quando as faturas em aberto não carregam, mantendo os cartões na tela
- Altura mínima dos cartões aumentada para caber os dados da fatura
- Novos testes unitários e e2e da fatura em aberto, das falhas de carregamento e da disposição dos cartões em várias larguras de tela

### 2.25.1 — 22/12/2026

O Início deixa de ter o botão "Nova transação"; o lançamento de compras continua disponível na gestão do cartão (/gestao-cartao).

- Removido do Início o botão "Nova transação", tanto o do topo quanto o flutuante do celular, junto com a janela de cadastro que ele abria
- Removido o atalho de teclado N no Início; ele continua valendo nas telas que têm botão principal, como /gestao-cartao
- Mantido o botão "Atualizar" como única ação no topo do Início
- Testes e2e ajustados: removido inicio-nova-transacao e incluída em botao-principal a verificação de que o Início não mostra o botão nem responde ao atalho N

### 2.25.0 — 22/12/2026

Lançar uma compra direto do Início, andar de mês com setas no cartão e em finanças e achar compras de outros meses pela busca.

- Novo botão "Nova transação" no Início (também pela tecla N e como botão flutuante no celular): cadastra a compra e atualiza os números sem sair da tela
- Novas setas "Mês anterior" e "Próximo mês" nos filtros da Gestão de Cartão e da Gestão Financeira, com virada de ano e desligadas nas pontas; no cartão, pulam os meses sem parcelas
- Nova lista "Em outros meses" na busca de transações do cartão: a partir de duas letras, mostra as compras de fora do mês aberto (até 20, das mais recentes) e, ao tocar, abre a primeira fatura da compra
- Filtro de cartão mantido ao trocar de mês na Gestão de Cartão; volta para "Todos" só quando o cartão não tem compras no mês escolhido
- Corrigida a falha ao trocar de mês na Gestão de Cartão: a tela avisa o erro e continua no mês em que estava
- Avisos no celular reposicionados acima do botão flutuante, para não ficarem sobre ele
- Setas de mês e botão principal transformados em componentes compartilhados (`SetasDeMes`, também usado em Energia, e `BotaoPrincipal`)
- Novos testes unitários e e2e para as setas de mês, a busca em outros meses e a nova transação no Início

### 2.24.2 — 22/12/2026

Telas mais fáceis de usar: no computador o botão principal vai para o topo da página, no celular os botões e campos ficam maiores para o toque, e há correções nas abas, no sino e no gráfico de energia.

- Botão principal (Nova transação, Nova conta, Novo cartão, Marcar, Novo produto, Nova rota, Novo carro e Nova pessoa) movido para o topo da tela no computador, sem flutuar sobre a lista; no celular continua flutuando, e o atalho N segue valendo
- Botões, abas, campos, caixas de seleção e chips clicáveis com pelo menos 44 px em telas de toque, assim como a faixa de telas do assunto e o nome das compras parceladas; com mouse, os tamanhos não mudam
- Espaço maior entre Editar e Excluir em cada cartão da tela Cartões
- Faixa de telas do assunto, no celular, rolada sozinha até mostrar a aba da tela aberta
- Campos obrigatórios marcados com asterisco no formulário de compra, e campo "Tipo de lançamento (cartão)" renomeado para "Cartão"
- Corrigida a troca de aba em Gestão Financeira e Gestão de Cartão: a aba tocada logo que a tela aparece continua aberta, junto com o ano e o mês no endereço
- Corrigido o painel do sino, que agora fecha com Esc logo depois de marcar uma conta como paga
- Corrigido o eixo do gráfico Curva de potência, em Energia, que cortava os números

### 2.24.1 — 22/12/2026

Organização do repositório: os desenhos e planos de desenvolvimento deixam de ser versionados, sem mudança no funcionamento do sistema.

- Removidos do repositório os desenhos e planos de implementação de "Avisos confiáveis" e "Fatura pelo dia de fechamento" (docs/superpowers)
- Pasta /docs/superpowers/ incluída no .gitignore, para que esses documentos fiquem só no ambiente local

### 2.24.0 — 22/12/2026

A compra lançada com a data real cai na fatura certa pelo dia de fechamento do cartão, e dá para ver e trocar a fatura antes de salvar.

- Novo campo opcional "Dia de fechamento da fatura" na tela Cartões, com o cartão mostrando "Fecha dia 25 · Vence dia 5" e aviso quando falta o vencimento para o cálculo valer
- Novo campo "Fatura" no formulário da compra, calculado pelo fechamento e vencimento do cartão (mês seguinte ao da compra quando falta um dos dois), com opções do mês da compra até 3 meses depois e texto dizendo de onde a fatura veio
- Recálculo da fatura ao mudar a data ou o cartão; compras já lançadas mantêm a fatura guardada ao editar os outros campos, cancelar parcelas ou reverter o cancelamento
- Previsão dos próximos meses, impacto no orçamento, extrato da compra, parcelas pagas sugeridas e resumo do cancelamento agora usam a fatura guardada (primeiraFatura), e a sugestão de compra indica a fatura da 1ª parcela
- Estorno lançado na fatura calculada pela data dele e pelo fechamento do cartão
- Mensagem ao salvar a compra informa em qual fatura ela ficou; data da compra e data do estorno passam a ser obrigatórias
- Requer antes a migração V35 do banco e o deploy da casa-api com diaFechamento em /v1/cartoes, os dias do cartão em GET /v1/filtros/tipos-lancamento e primeiraFatura nas compras e parcelas
- Testes unitários e e2e do cálculo da fatura, da troca manual, das compras antigas e do estorno, além do desenho e do plano em docs/superpowers

### 2.23.0 — 22/12/2026

O sino passa a mostrar contas e faturas atrasadas dos últimos 12 meses, permite marcá-las como pagas ali mesmo e abre cada aviso na tela onde ele se resolve.

- Botão "Marcar como paga" no sino para conta ou fatura avisada sozinha, com "Desfazer"; com mais de 3 atrasadas, aparece um aviso só, com a quantidade e o total, que abre Finanças no mês da mais antiga.
- Nova faixa "Contas atrasadas" em Finanças, visível em qualquer mês aberto: lista por mês, "Ver mês", "Marcar como paga" e "Marcar todas como pagas", que pede confirmação e usa o vencimento de cada uma como data do pagamento.
- Fatura separada por cartão em Finanças, cada uma com valor, vencimento e situação próprios, e com a mesma marcação de paga da tela Cartões; os avisos seguem o vencimento do cartão, e não mais o dia 20 (sem vencimento cadastrado, vale o fim do mês).
- Selo do financiamento mostra em vermelho quantas parcelas estão atrasadas, no lugar de "Em dia", "Mais da metade" ou "Termina agora".
- Novos avisos no sino: vacinas atrasadas por criança (urgente) e, para administradores, alertas do ar-condicionado, com compressor no máximo como urgente.
- Avisos de passagem usam o preço-alvo ou a queda definida em cada rota ativa, em vez de 10% fixos; avisos de servidor, internet e Crescimento abrem direto na aba certa.
- Corrigido o sino que podia dizer "Tudo em dia!" quando as finanças não carregavam: agora avisa "Não foi possível conferir as contas". Finanças já aberta também passa a trocar de mês e pessoa ao tocar em um aviso.
- Requer no servidor a versão da casa-api com GET /v1/faturas (por período) e PUT /v1/faturas/{ano}/{mes}/cartoes/{cartaoId}; a ordem prevista é migration V34 (fatura paga por cartão), API e depois este front.

### 2.22.0 — 22/12/2026

O sino do topo passa a mostrar também os avisos não urgentes, em uma seção separada abaixo dos alertas importantes.

- Nova seção "Outros avisos" no painel do sino, com as oportunidades e os acompanhamentos listados depois dos alertas urgentes; cada aviso leva para a tela dele
- Número no sino continua contando só os alertas urgentes; curiosidades e avisos sem prioridade seguem fora do painel
- Mensagem "Nenhum alerta agora. Tudo em dia!" exibida apenas quando não há alertas urgentes nem outros avisos
- Testes unitários e e2e do sino ampliados para a nova seção e para o caso em que só há avisos não urgentes

### 2.21.0 — 22/12/2026

O Início fica mais enxuto, sem o Resumo do dia, as telas de finanças deixam de mostrar as dicas de economia e o cartão de cada ar-condicionado ganha um termostato em arco.

- Novo termostato em arco no cartão de cada ar (escala de 16 a 30 °C): temperatura ajustada no centro, marcador na escala, faixa até a temperatura ambiente quando o ar está ligado e botões de − e + logo abaixo. Ambiente e potência agora ficam na linha seguinte.
- Removido o Resumo do dia do Início. Os avisos urgentes continuam no sino, que leva à tela de cada um; os demais não têm mais lista própria, e a saudação do topo destaca só um aviso.
- Removidas as ações rápidas que ficavam nos avisos: "Paguei" nas contas, "Feito" nos compromissos da agenda e "Já foi realizada" nas consultas do Crescimento. Saiu também o link "Ver o resumo do dia" do sino.
- Removidos os avisos de geração solar e de valor do carro (FIPE) que apareciam no Resumo do dia e na saudação; os cartões próprios desses assuntos continuam no Início.
- Removido o quadro "Onde economizar" da Gestão Financeira e da Gestão de Cartão, com as dicas e a economia estimada, e o quadro "Saúde financeira" (nota de 0 a 100) da Gestão de Cartão.
- Layout ajustado: Minhas finanças ocupa a largura toda do Início, com os números em 4 colunas em telas maiores, e a Evolução ocupa a largura toda na Gestão Financeira.
- Texto de ajuda dos juros no cadastro de conta parcelada atualizado: agora informa que eles aparecem no extrato do financiamento.
- Retirados os cálculos que só serviam às dicas, à nota e ao resumo, com seus testes; novos testes unitários do termostato e e2e ajustados para o sino e para o Início sem o Resumo do dia.

### 2.20.0 — 22/12/2026

Na tela Ar-condicionado, o Consumo agora tem um filtro de período com datas De/Até e atalhos, que também vale para o mapa de quando cada ar fica ligado. Há ainda um novo gráfico de potência com uma linha por ar.

- Novo filtro de período no Consumo: campos De/Até, atalhos Hoje, 3, 5 e 10 dias e setas de dia anterior/próximo quando o período é de um só dia. A tela abre em hoje.
- Validação do período: a data inicial não pode ser depois da final, o período não pode passar de hoje e vai até 366 dias. Com período inválido aparece o aviso e a API não é consultada.
- Números do Consumo ligados ao período escolhido: total, custo, maior hora (em um dia) ou média por dia (em vários). O gráfico mostra barras por hora em um dia e por dia em vários.
- Novo gráfico de potência também na aba Todos, com uma linha por ar: por minuto em um dia e média de cada hora em até 10 dias. Acima disso, a tela pede para escolher um período menor.
- Mapa "Quando cada ar fica ligado" passa a usar o período escolhido, no lugar dos últimos 30 dias fixos.
- Removidos a escolha Dia/Mês/Ano, os números fixos de hoje, da semana e do mês e a linha "Hoje" do cartão de cada ar. O cartão agora só avisa "Sem leitura recente".
- Detalhes do dia na aba de cada ar (pico, potência média ligado, tempo ligado e temperatura) aparecem só quando o período é de um dia. O gráfico separado de consumo por hora foi retirado.
- Testes e2e e unitários do filtro de período, da potência e do consumo, com os dados falsos do ar-condicionado reunidos em arCondicionadoFalso.ts.

### 2.19.1 — 22/12/2026

O modo escuro deixa de usar o preto puro e passa a um grafite mais suave, e os avisos aparecem com as cores do sistema.

- Modo escuro com fundo grafite (#1a1b1f) no lugar do preto puro, com cartões, menu, cinzas, vidro e barra do topo um pouco mais claros
- Cor da barra do navegador e do app instalado no modo escuro (theme-color no index.html) ajustada para o novo fundo
- Cores escuras do módulo Crescimento (cartões, fundo destacado, texto suave e bordas) alinhadas ao novo tema
- Avisos (Alert padrão de sucesso, informação, alerta e erro) agora usam o fundo, o texto e o ícone dos tons da casa, e não mais o quase preto padrão do MUI; as mensagens rápidas continuam com fundo forte
- Testes unitários e e2e atualizados para as novas cores, com novos testes do fundo verde e vermelho das mensagens rápidas de sucesso e de erro

### 2.19.0 — 22/12/2026

Todas as telas ganham um visual novo, com navegação de vidro, ícones coloridos de app e um painel do mês que mostra para onde vai o dinheiro.

- Novo visual em todas as telas: fundo claro #f2f2f7 e escuro preto, fonte Inter com tamanho óptico (a Baloo 2 saiu), ícones arredondados e títulos sem caixa alta.
- Navegação refeita: no celular, a barra de baixo agora é uma pílula de vidro flutuante; menu lateral, topo, sino e menu do usuário foram ajustados ao mesmo estilo; o componente Pilula foi removido.
- Novo componente IconeDeApp (ícone branco sobre quadrado colorido) usado no menu, no rail, na tela Mais e nos badges de ícone.
- Novo Painel do mês (PainelDoMes) no Resumo da Gestão Financeira e em Minhas finanças do Início: total em destaque, barra com a divisão entre contas fixas, cartão e sobra, e os números do mês logo abaixo.
- Seletores de mês da Gestão de Cartão e da Gestão Financeira agora mostram o nome do mês com acento e inicial maiúscula (ex.: “Março”).
- Cartão de geração solar do Início redesenhado com um céu que muda de dia para noite (com estrelas), a curva do dia com o sol na posição atual e o eixo de horas das 6h às 18h.
- Cores de tema do PWA (manifest e theme-color do index.html) atualizadas para o novo fundo.
- Testes novos: unitários de fatiasDoMes, opcoesDeMes, ceu e tokens; e2e painel-do-mes; os e2e existentes foram ajustados ao novo visual.

### 2.18.0 — 21/12/2026

A seção Consumo do Ar-condicionado agora mostra quanto os ares gastaram hoje, nesta semana e neste mês, com o custo, e o gráfico exibe o total de cada barra.

- Novos números Hoje, Esta semana (a partir de segunda) e Este mês (a partir do dia 1º) na seção Consumo, em kWh e com o custo pela tarifa; em Todos somam os ares e na aba de cada ar mostram só ele
- Sem kWh medido, esses números mostram traço e nenhum custo
- Cada barra do gráfico de consumo mostra o total dos ares acima dela, e o quadro que aparece ao passar o mouse sobre a barra traz a linha Total quando há mais de um ar
- No celular, os totais das barras ficam ocultos quando o gráfico tem mais de 12 barras (como nos 30 dias), para não se sobreporem
- A leitura dos dias do ar passou a cobrir 31 dias, para fechar o mês; o gráfico por dia continua com os últimos 30
- Se só a leitura dos últimos dias falhar, aparece o aviso no Consumo e o gráfico por mês continua aparecendo
- Card de número reaproveitado entre o Consumo e o Dia do ar (componente Numero)
- Novos testes unitários (consumoRecente, desdeODia, comTotal, totalDaBarra) e testes e2e das somas e dos totais das barras

### 2.17.23 — 20/12/2026

No cartão de cada ar-condicionado da tela Ar-condicionado, a potência de agora sai do rótulo do esforço do compressor e ganha um destaque próprio, ao lado da temperatura ambiente.

- Novo bloco "Potência agora" no cartão do ar (CartaoDoAr), com o valor em W em destaque. Aparece também com o ar desligado (0 W) e fica oculto quando o aparelho não mede potência
- O rótulo do esforço do compressor mostra só o esforço e há quanto tempo está no máximo, sem a potência (função rotuloDoEsforco simplificada)
- Testes unitários de rotuloDoEsforco atualizados e testes e2e novos para a potência: valor em destaque, 0 W com o ar desligado e bloco oculto no ar sem medição

### 2.17.22 — 20/12/2026

Os testes e2e agora rodam em paralelo e o `npm run check` roda as verificações ao mesmo tempo, então a validação fica mais rápida.

- Playwright configurado com fullyParallel e 4 workers (antes era 1 worker, em série)
- Script check do package.json roda sem-ia primeiro e depois typecheck, lint e format:check em paralelo; falha se qualquer um falhar (o npm run test deixou de fazer parte do check)
- Testes e2e ajustados para não disputarem dados no banco de teste: o pagamento da fatura de cartão virou um teste próprio, na fatura de março e só no projeto computador; a compra parcelada da Gestão do Cartão mudou para julho de 2031 e é aberta direto pela URL
- Testes de Início/Contas rodam em série e só no computador, para as contas de um projeto não se misturarem com as do outro
- Testes de Carros, layout do celular e Ventilação mais estáveis: nova tentativa ao abrir a exclusão, espera pelo link Família e seletor de texto mais específico

### 2.17.21 — 20/12/2026

O seletor de fotos do Crescimento agora avisa antes de enviar quando a escolha passa do limite de 30 fotos por registro.

- Limite de 30 fotos por registro conferido no SeletorFotos do Crescimento antes do envio: se passar, nenhuma foto é enviada e aparece um aviso dizendo quantas ainda cabem (ou pedindo para tirar alguma quando já há 30).
- Nova função avisoDeFotosDemais e constante MAXIMO_DE_FOTOS_DO_REGISTRO em navegacaoDasFotos.ts, com testes unitários para os três casos (cabe, passa do limite, registro já cheio).
- Corrigido: o campo de arquivo agora é limpo logo ao escolher as fotos, assim dá para escolher os mesmos arquivos de novo depois do aviso.
- Teste e2e do Crescimento estendido: escolhe 31 fotos de uma vez e confere o aviso e que nenhuma foto foi adicionada.

### 2.17.20 — 20/12/2026

O PDF de gastos do cartão foi reorganizado em partes menores e testadas, e o sistema agora confere os dados guardados no navegador antes de usá-los, sem mudar o que o usuário vê.

- PDF da Gestão de Cartão dividido em módulos (coresDoPdf, conteudoDoPdfCartao, graficoDosProximos, tituloDaSecao), com o mesmo resultado visual e testes para textos, indicadores, tabela, eixo do gráfico e nome do arquivo
- Corrigido o texto "ainda há parcelas após…" do PDF, que podia quebrar quando não havia nenhum mês no gráfico
- Sessão guardada no navegador (casa.sessao) agora é validada: formato errado, token vazio ou data de expiração inválida apagam a sessão em vez de serem usados
- Última compra lembrada na Nova transação só aproveita tipo e categoria quando são texto; dados em outro formato são ignorados
- Novo utilitário utils/chaves (ehChaveDe, chavesDe, ehObjeto, valorSimples), com testes, usado nos selects de Agenda (repetição e alerta), Crescimento (papel na família) e Pessoas (perfil), que passam a aceitar só valores conhecidos
- Removidas conversões forçadas de tipo (casts) em gráficos, DataTable, atalho do botão flutuante, Energia, FIPE do painel, câmbio da Home e tema

### 2.17.19 — 20/12/2026

O cálculo da visão mensal de finanças foi reorganizado para ficar mais fácil de manter. Quem usa a tela não vê nenhuma mudança.

- Refatorado o cálculo da visão mensal (src/lib/financas/visaoMensal.ts): os tipos, os financiamentos e os insights saíram para módulos próprios (tiposDaVisao, financiamentosDaVisao, insightsDaVisao e apoioDaVisao).
- Insights da visão mensal divididos em uma função por regra: cartão acima da média, renda e sobra, reajuste, parcelamentos que terminam, conta variável subindo, vencimentos concentrados, antecipação de parcelas e valores estimados.
- Limites dos alertas viraram constantes com nome (meta de sobra de 20%, sobra crítica de 10%, reajuste mínimo de 3%, janela de 5 dias, média do cartão de 6 meses, série de 12 meses), sem mudar os valores.
- Novos testes dos insights: faixas de sobra da renda, conta variável subindo três meses, vencimentos concentrados, contas com valor estimado, filtro e ordem dos financiamentos e ordem dos alertas por gravidade.

### 2.17.18 — 20/12/2026

As mensagens de erro agora são tratadas do mesmo jeito em todas as telas: quando a falha não traz um texto, aparece um aviso claro em vez de uma mensagem vazia.

- Nova função mensagemDoErro em src/utils/erros.ts, com o texto padrão "Não foi possível concluir. Tente de novo." (ERRO_PADRAO)
- Substituídos os casts `(e as Error).message` e `e instanceof Error ? e.message : ...` pela nova função nas telas de Agenda, Ar-condicionado, Cartões, Crescimento, Gestão do Cartão, Gestão Financeira, Home, Login, Passagens, Pessoas, Preços, Servidor (incluindo Pi-hole) e Veículos
- Corrigido o caso de erro sem mensagem ou que não é Error: antes a tela ficava com o aviso vazio, agora mostra o texto padrão ou o texto próprio da tela
- Hooks compartilhados (useDadosDoMes, useExclusaoAdiada, useFiltrosCompra, useOrcamentoCartao, useParcelasDoCartao, usePainelDoRobo) e o getErrorMessage de services/api.ts passaram a usar a mesma função
- Ajustada a verificação de AbortError no compartilhamento do cartão do Crescimento, que deixou de usar cast
- Testes unitários novos para mensagemDoErro em src/utils/erros.test.ts

### 2.17.17 — 19/12/2026

Telas de cartões, faturas, transações e contas do mês reorganizadas em partes menores, com as regras de cálculo e os textos cobertos por testes, sem mudar o que o usuário vê.

- Faturas do Cartão divididas em barras das faturas, filtros e linha da compra, com a regra das barras e do filtro de compras movida para funções testadas (barrasDasFaturas, comprasDaFatura)
- Gestão do Cartão dividida: gráfico de evolução mensal separado, filtros, células e formulário da transação em componentes próprios, e envio, estorno e dados da compra em hooks (useEnvioDaTransacao, useEstornoDaTransacao, useDadosDaCompra)
- Cancelamento de parcelas com o resumo em componente próprio e os textos e cálculos (parcelas removidas, custo real, meses livres) em funções testadas
- Contas do mês (Gestão Financeira) com campos do formulário e células da tabela separados, e filtros, subtítulo e vencimento curto testados
- Extrato de parcelas e de financiamento com partes do extrato separadas e regras de agrupamento por ano, totais e barra da vida testadas
- Tabela genérica (DataTable) com o corpo em CorpoDaTabela e a paginação em funções testadas (paginaDaTabela)
- Contextos do cartão e da gestão financeira simplificados com os hooks useConsultaNaUrl, useParcelasDoCartao e useAcoesDoMes

### 2.17.16 — 19/12/2026

Mais telas grandes foram divididas em partes menores e a regra delas ganhou testes. Para quem usa o sistema, nada muda.

- Agenda dividida: as vistas, o relógio da hora atual e o arrastar para andar entre os períodos agora ficam em arquivos próprios (VistasDaAgenda, useAgora, useArrasteParaAndar)
- Crescimento dividido em abas, campos da criança e do registro, gráfico da curva, faixa dos marcos, cartão do lugar, controles do carrossel e cartão de exame
- Regra do Crescimento separada e testada: página do álbum, carrossel, linhas da curva, faixas dos marcos, ficha da criança, lista de exames e comparações das medidas
- Solar do Home dividido em partes e estilo próprio, com a regra do cartão solar testada (cartaoSolar)
- Pi-hole do Servidor dividido: células e filtros do Registro, Listas e Domínios, formulários Nova lista e Novo domínio, e hooks de leitura e de regra do domínio, com testes da regra de cada aba
- Saúde do Servidor dividida: Host (manutenção e textos do sistema), Internet (KPIs e textos), Saúde dos discos e alvos da Ventilação, com testes da regra
- Veículos: cartão do veículo separado e textos testados (textosDoVeiculo)

### 2.17.15 — 19/12/2026

Refatoração interna de cinco telas (Cartões, Álbum do Crescimento, Próximos meses do cartão, Gestão financeira e Pi-hole), que foram divididas em componentes menores com a regra testada. Nada muda para quem usa o sistema.

- Tela Cartões dividida em CartaoVisual e FormularioDoCartao. A regra de cor, vencimento e validação foi para cartoes.ts, que agora tem testes
- Diálogo do álbum do Crescimento: os campos do lugar foram para CamposDoLugar e as funções formComRegistro e podeGuardar passaram a ter testes
- Próximos meses do cartão dividido em GraficoDosProximosMeses e FimDosParcelamentos. Os textos e a escala do gráfico foram para textosDosProximosMeses.ts, com testes
- Dialogos.tsx da Gestão financeira separado em AntecipacaoDialog, ExcluirContaDialog e ValorDialog. As mensagens e a formatação foram para dialogos.ts, com testes
- Tela do Pi-hole: o controle de bloqueio foi para ControleDoPihole e os textos e tons de bloqueio e de servidores DNS foram para bloqueioDoPihole.ts, com testes

### 2.17.14 — 19/12/2026

As telas de Ar-condicionado, Crescimento (Diário), Passagens, Preços e Servidor foram reorganizadas por dentro, com a regra fora dos componentes e coberta por testes, e o formulário de rota de Passagens agora sempre abre com os dados certos.

- Tela Ar-condicionado dividida em CartaoDoAr e DetalhesDoAr, com a regra do cartão em cartaoDoAr.ts e testes próprios
- Diário do Crescimento dividido em ItemDoDiario e FotosDoRegistro, com a lógica em diario.ts e testes
- Tela Passagens dividida em CartaoRota, TabelaSeries e AlertasDePassagens, com a regra da tela em telaDePassagens.ts e testes
- Corrigido o formulário de rota de Passagens: ao reabrir, o que não foi salvo é descartado e a edição mostra a rota escolhida (o formulário é recriado a cada abertura em vez de usar useEffect)
- Novo teste e2e para reabrir o formulário de rota e para a edição de rota
- Tela Preços dividida em CartaoProduto e AlertasDePrecos, com a regra em telaDePrecos.ts e testes
- Abas Agora e Processos do Servidor divididas em CartoesDoAgora, PartesDoAgora, ListaDiscos, ResumoDosProcessos e TabelaDeProcessos, com a lógica em rodapesDoAgora.ts e processos.ts e testes; ajustes nos imports de HistoricoDiscos e SaudeDiscos

### 2.17.13 — 19/12/2026

Organização interna do código das Finanças, do Cartão, do Crescimento e do Servidor, com testes novos e sem mudar o funcionamento das telas.

- Gestão do Cartão: orçamento do cartão movido para o hook useOrcamentoCartao e regras da consulta (pessoa pelo nome, mesma consulta, aviso de pessoa sem cadastro, separação dos meses anteriores e seguintes) levadas para lib/financas/consultaCartao, com testes
- Gestão Financeira: leitura dos dados do mês e dos próximos 12 meses movida para os hooks useDadosDoMes e useFuturoDoMes; marcação de lançamento pago e troca do lançamento salvo levadas para lib/financas/lancamentosDoMes, com testes
- Nova função mesesAPartirDe em agruparPorMes para montar meses seguidos com as parcelas de cada um, com testes que incluem a virada do ano
- Crescimento: tela de boas-vindas, menu da criança e escolha da criança separados em componentes próprios; abas, criança e família escolhidas, idade no título e atualização dos dados da tela levadas para telaDoCrescimento, com testes
- Crescimento: mensagem padrão "Não foi possível criar a família." quando a criação falha sem mensagem de erro
- Transação do cartão: cabeçalho do diálogo separado no componente CabecalhoDaTransacao; cálculo do mês atual e da largura do diálogo levados para lib/financas/transacao, com testes
- Servidor: leitura e atualização periódica dos dados movidas para o hook useDadosDoServidor e textos da tela (subtítulo, hora da leitura, SMART dos discos, título do dia) levados para textosDoServidor, com testes

### 2.17.12 — 19/12/2026

As telas Agenda, Crescimento, Contas, Passagens e Home foram reorganizadas por dentro, sem mudar o que a pessoa vê, e ganharam testes para as regras de cada uma.

- Agenda: barra de navegação separada em BarraDaAgenda e regras da tela movidas para telaDaAgenda.ts (compromisso novo, edição, mensagem de exclusão, gesto de arrastar), com testes
- Crescimento: Álbum, Carrossel, Registro e Vacinas divididos em componentes menores (Polaroid, RegistroDaVacina, PartesDasVacinas) e regras levadas para albumDialog.ts, carrosselAlbum.ts, registroDialog.ts e vacinas.ts, com testes
- Contas: formulário de conta dividido em PartesDaConta; o resumo das parcelas e a validação foram para formConta.ts (resumoDaConta, validarConta), com testes
- Novo teste e2e: uma conta parcelada nova mostra o resumo das parcelas e grava o que foi escolhido
- Passagens: formulário de rota dividido em PartesDaRota, com as regras e os testes em formRota.ts
- Home: painel dividido em Indicadores, GeracaoNoAno, ValorDoCarro e CambioHoje; os cálculos (economia no mês e no ano, variação no ano, barras do ano, primeiro nome, data por extenso) foram para painel/numerosDoPainel.ts, com testes

### 2.17.11 — 19/12/2026

O módulo Crescimento foi reorganizado no padrão de pastas do resto do sistema, e nada muda para quem usa.

- Telas, diálogos e utilitários do Crescimento movidos de src/modulos/crescimento para src/views/Crescimento
- Cliente da API do Crescimento movido para src/services/crescimento.ts e tipos para src/types/crescimento.ts
- Removido o adaptador diretorio.ts: listarUsuarios e o tipo UsuarioDisponivel agora ficam no serviço e nos tipos do Crescimento, e a URL de pessoas vem de API_URLS.PESSOAS
- Atualizados os imports em App.tsx, no hook useAvisos e nas regras de avisos do Crescimento
- Mapa de áreas do e2e (e2e/areas.txt) ajustado para os novos caminhos do Crescimento

### 2.17.10 — 19/12/2026

O comparativo entre anos da Energia agora avisa quando um ano não carregou, e esta versão também traz limpeza de código nos hooks de Crescimento, Finanças e Compras.

- Aviso no comparativo entre anos da Energia quando a geração de algum ano não carrega (ex.: "Não foi possível carregar a geração de 2024, 2025 e 2026."), no lugar do erro que só ia para o console
- Lista de anos do filtro das Finanças extraída para src/lib/financas/anosParaEscolher.ts, agora acompanhando o ano atual na virada do ano
- Hook useCarregar do Crescimento simplificado: recebe a função já memorizada e a versão, e as telas Início, Álbum, Curvas, Exames, Marcos e Vacinas foram ajustadas a isso
- Dependências do carregamento inicial de useFiltrosCompra declaradas por completo, sem desligar a regra do lint
- Rótulo do topo das barras do Futuro (Finanças) tipado com LabelProps no lugar de any
- Testes unitários de anosParaEscolher e avisoDosAnosQueFalharam, e teste e2e do aviso de ano que falhou no comparativo da Energia

### 2.17.9 — 19/12/2026

Reorganização interna do código dos avisos e das datas, sem mudança no que o usuário vê.

- Regras dos avisos do Resumo do dia (agenda, finanças, crescimento, monitoramento, servidor) movidas de views/Home/avisos para src/lib/avisos, junto com os testes
- Hooks useAvisos e useFinancasHome movidos de views/Home para src/hooks; AvisosContext, Início e Minhas finanças passam a importar de lá
- Função diasAtras movida de views/Servidor/formatos para utils/format e usada pelas telas Servidor, Internet, Ventilação e Ar-condicionado
- Novos testes de diasAtras: dia de hoje, dias à frente e virada do ano

### 2.17.8 — 18/12/2026

Teste e2e do sino de alertas ficou mais estável e deixou de falhar de forma intermitente.

- Corrigido o teste e2e "o Início e o sino dividem a mesma leitura dos avisos" (e2e/testes/sino.spec.ts): agora ele espera o botão Alertas sair do estado "carregando" antes de começar a contar as leituras de GET /v1/passagens

### 2.17.7 — 18/12/2026

Refatoração interna dos avisos do Resumo do dia e do sino. O sistema continua funcionando igual para quem usa.

- Tipo InsightDia (e TomInsight) movido de views/Home/painel/tipos para o novo arquivo compartilhado src/types/avisos.ts
- Constante PRIORIDADE dos avisos movida de views/Home/avisos/comum para o novo src/lib/prioridadeDosAvisos.ts, sem a reexportação antiga em views/Home/avisos
- Sino do topo, AvisosContext, Resumo do dia, Saudação, painel de insights e geradores de avisos (agenda, crescimento, finanças, monitoramento, servidor) passam a importar dos novos locais
- Componentes compartilhados (Layout/Sino) deixam de depender de arquivos da tela Início
- Testes do sino e dos avisos ajustados aos novos imports

### 2.17.6 — 18/12/2026

O teste e2e de cancelar parcelas na Gestão de Cartão passou a valer para qualquer data, sem depender de quantas parcelas já estão pagas.

- Ajustado o teste e2e "cancelar parcelas volta com as pagas sugeridas e sem estorno a cada abertura" (gestao-cartao.spec.ts): ele não exige mais "Cancelar 2 parcelas" fixo. Agora guarda o texto sugerido do botão e confere que esse texto volta quando o diálogo é aberto de novo.
- O teste agora usa o botão "Diminuir parcelas pagas" quando o "Aumentar parcelas pagas" estiver desabilitado. Assim ele não quebra quando a data atual muda o número de parcelas pagas.

### 2.17.5 — 18/12/2026

Arquivos do front reorganizados: as peças usadas só pela Gestão de Cartão agora ficam na pasta da própria tela. Nada muda para quem usa o sistema.

- Movidos os componentes de transação (TransacaoModal, TransacoesTable, diálogos de exclusão e extrato, campos da compra, cancelamento de parcelas, impacto da compra e peças da linha) de src/components/financas para src/views/GestaoCartao/Transacoes
- Movidos os gráficos CategoryBars e ShareBar de src/components/charts para src/views/GestaoCartao/Graficos
- Movida a regra valorDoMes, com o teste, de src/views/GestaoFinanceira para src/lib/financas, porque a Gestão de Cartão e a Gestão Financeira usam as duas
- Atualizados os imports nos filtros da Gestão de Cartão e da Gestão Financeira, sem nenhuma mudança de comportamento

### 2.17.4 — 18/12/2026

O formulário de transação da Gestão de Cartão agora sempre abre limpo e na aba certa, sem trazer dados, erros ou estorno de uma abertura anterior.

- Corrigido o formulário de transação da Gestão de Cartão: cada abertura recria o formulário do zero, em vez de limpar os campos depois de aberto. Assim não aparecem por um instante o produto, o valor ou a aviso de erro da abertura anterior.
- Corrigido o cancelamento de parcelas: as parcelas pagas sugeridas voltam a cada abertura, e o estorno vem desmarcado e sem valor.
- Editar uma compra depois de cancelar parcelas agora abre na aba Dados da compra, e Nova transação abre sem as abas de cancelamento.
- Título, abas e rodapé do modal de transação movidos para o novo componente PartesDaTransacao.
- Novos testes e2e da Gestão de Cartão cobrindo a limpeza do formulário, o aviso de erro, a aba de abertura e o estado do cancelamento entre aberturas.

### 2.17.3 — 18/12/2026

Refatoração interna das telas de Gestão do Cartão, Crescimento, Servidor e Veículos, com novos testes e sem mudança no que o usuário vê.

- Gestão do Cartão: modal e tabela de transações divididos em arquivos menores (CamposDaCompra, AcoesDaTransacao, PecasDaTransacao), com a lógica movida para src/lib/financas/transacao.ts e transacoes.ts
- Crescimento: seletor de fotos e visualizador separados de componentes.tsx; a navegação entre fotos foi para navegacaoDasFotos.ts
- Servidor: gráfico, histórico dos discos e resumo do dia separados de HistoricoDia.tsx; o cálculo das séries e eixos foi para seriesDoDia.ts
- Veículos: formulário dividido em campos da ficha, pesquisa FIPE e características, com os hooks useOpcoes e usePesquisaFipe e a lógica em fichaDoVeiculo.ts
- Novos testes unitários para transação, navegação das fotos, séries do dia do servidor e ficha do veículo
- Novo teste e2e da Gestão do Cartão: cadastra uma compra parcelada, edita e cancela as parcelas restantes

### 2.17.2 — 17/12/2026

Correções nas telas de Passagens, Gestão Financeira, Energia, Preços e Veículos: o formulário de rota valida antes de enviar e os números e porcentagens aparecem certos nos limites.

- Formulário de rota em Passagens: o botão "Criar rota" só é liberado com nome, origem, destino e data de ida (ou início e fim da janela) preenchidos. Antes, só a API barrava
- Erro "Antes do início" no campo de fim da janela de datas quando o fim vem antes do início
- Gestão Financeira: corrigida a folga de meio ponto na meta da sobra da regra 50/30/20 e na cor da sobra do mês. Agora 19,6%, que aparece como "20%", conta como dentro da meta
- Financiamentos: corrigido o plural em "falta pagar" ("1 parcela · 1 atrasada")
- Energia: potências entre 999,5 W e 1 kW aparecem como "1 kW" e não mais como "1000 W"
- Preços e Veículos: variação percentual sem "-0,0%", usando o novo formatador formatVariacao compartilhado
- Testes unitários e o teste e2e de Passagens cobrem os novos cenários

### 2.17.1 — 17/12/2026

Os formulários de conta e de carro agora abrem certos a cada vez, e o código das telas foi reorganizado com mais testes.

- Corrigido o formulário de conta da Gestão Financeira: abre com os dados da conta editada e volta limpo ao criar uma conta nova, sem trazer o rascunho anterior
- Corrigido o formulário de carro: volta limpo a cada abertura (nome, cor, marca, modelo e código FIPE) e pede as marcas da FIPE (GET /v1/veiculos/fipe/marcas) uma vez só
- Tela do Ar-condicionado dividida em componentes próprios: Consumo, Dia do ar e Quando cada ar fica ligado, sem mudar o que aparece na tela
- Cálculos e textos das telas Energia, Gestão de Cartão, Gestão Financeira, Passagens, Preços e Veículos tirados dos componentes para arquivos de apoio, com testes unitários novos
- Ajustados os hooks do React para declarar as dependências certas, sem desligar a regra do lint
- Novos testes e2e dos formulários de carro e de conta, e a área ar-condicionado incluída no mapa de testes e2e

### 2.17.0 — 17/12/2026

A tela Ar-condicionado ganha uma seção Consumo única, com escolha de aparelho e de período (Dia, Mês ou Ano) e histórico de todos os anos, além de cartões mais enxutos com os detalhes recolhidos.

- Nova seção Consumo na tela Ar-condicionado: escolha do aparelho (Todos ou cada ar) e do período Dia (últimos 30 dias), Mês (últimos 12 meses) ou Ano (todos os anos), com total, custo ou ar mais usado, média do período e lista de quem mais consome. As abas por aparelho deixam de existir.
- Histórico por mês e por ano lido ano a ano em GET /v1/ar-condicionado/dias, do ano atual para trás, até achar um ano sem leitura (no máximo 10 anos), atualizado a cada 30 minutos.
- Quando o ar escolhido não mede kWh, a tela mostra o uso em horas, mesmo que outro ar meça consumo.
- Dia de cada ar dentro da seção Consumo: setas para trocar o dia, números do dia (consumo, pico, potência média ligado, tempo ligado) e gráficos de potência, consumo por hora e temperatura ajustada × ambiente. O gráfico de consumo acumulado no dia foi retirado.
- Cartão de cada ar reorganizado: temperatura ajustada entre os botões de subir e baixar, potência de agora ao lado do esforço do compressor, linha Hoje com tempo ligado, kWh e custo, e botão Detalhes que abre modo, filtro, régua do esforço, ficha da etiqueta, manual e o campo Potência da etiqueta.
- Alertas mostrados no topo da tela, com cor por nível (crítico, atenção e aviso), e ocultos quando não há nenhum.
- Mapa "Quando cada ar fica ligado" passa para um painel recolhível no fim da tela.
- Testes unitários e e2e atualizados para a nova tela (períodos, leitura ano a ano, dia do ar, cores dos alertas e resposta atrasada de outro dia).

### 2.16.0 — 15/12/2026

O cartão de cada ar-condicionado agora mostra a ficha da etiqueta do aparelho e um link para o manual do usuário no site da LG.

- Nova ficha da etiqueta no cartão de cada ar na tela Ar-condicionado: modelo, capacidade em BTU, ciclo (só frio ou quente e frio), selo do Inmetro com consumo em kWh/mês e corrente.
- Novo link "Manual do usuário (LG)" em cada cartão. Ele abre o manual do modelo no suporte da LG em uma nova aba.
- Fichas cadastradas em src/views/ArCondicionado/fichas.ts para climate.ar_condicionado_quarto, climate.ar_condicionado e climate.ar_condicionado_2. Um ar sem ficha cadastrada continua sem ficha e sem link.
- Novos testes unitários da ficha e do resumo e novo teste e2e do cartão com a ficha e o link do manual.

### 2.15.0 — 15/12/2026

A tela Ar-condicionado agora permite ligar, desligar, trocar o modo e ajustar a temperatura de cada ar pelo próprio cartão.

- Novos comandos em cada cartão da tela Ar-condicionado: botão Ligar/Desligar, botões − e + de temperatura e seleção de Modo (Resfriando, Desumidificando, Ventilando, Aquecendo, Automático)
- Comandos enviados pelo endpoint POST /v1/ar-condicionado/comando (ações LIGAR, DESLIGAR, TEMPERATURA e MODO). Precisa de uma casa-api que já tenha esse endpoint
- Temperatura ajustada de 1 em 1 grau, entre 16 e 30 °C. Sem temperatura lida, o ajuste parte de 24 °C. Toques seguidos somam a partir do último valor enviado até chegar uma leitura nova
- Modo heat_cool aparece como Automático. Com o ar desligado ou sem conexão, a seleção de modo fica vazia
- Aviso de sucesso ('a leitura atualiza em até 1 minuto') ou a mensagem de erro da API no cartão. Os botões ficam desativados enquanto o comando não tem resposta, e a leitura dos ares é recarregada depois de cada envio
- Testes unitários (temperaturaAjustada, proximaTemperatura, modoDaSelecao) e testes e2e dos comandos

### 2.14.3 — 15/12/2026

As fotos do Crescimento ficaram mais leves e abrem mais rápido: o navegador baixa a miniatura quando ela basta, e o visor mostra a foto na hora e já deixa a vizinha baixada.

- Fotos do Diário e capas do carrossel do Álbum no Início com srcset (miniatura 480w e média 1600w): o navegador baixa a menor versão que serve para o tamanho na tela
- Visor de fotos mostra a miniatura na hora, que já costuma estar no cache, e coloca a média no lugar dela quando termina de baixar
- Visor já baixa a próxima foto e a anterior, para que passar de foto não espere a rede
- Visor com a foto no tamanho e na proporção dela: tocar na foto não fecha mais o visor e tocar no fundo escuro ao redor fecha
- Novo módulo imagens.ts (srcSetFoto, srcDoVisor, fotosParaAdiantar, proporcaoFoto), com testes unitários
- Teste E2E do Crescimento ampliado: srcset, troca da miniatura pela média no visor, fechar pelo fundo, navegação entre duas fotos e capa do Álbum

### 2.14.2 — 15/12/2026

Os testes e2e passam a usar, para o admin de teste, uma senha sorteada a cada rodada, sem senha fixa no repositório.

- Senha do admin de teste (admin@e2e.local) sorteada a cada execução do e2e/rodar.sh e gravada no banco de teste vazio como hash bcrypt via pgcrypto. A extensão é removida logo depois
- Removida a senha fixa do admin que ficava no e2e/rodar.sh: o Playwright agora recebe em E2E_SENHA a senha gerada na rodada

### 2.14.1 — 15/12/2026

Os testes e2e agora entram com o administrador que já vem nos dados de teste, em vez de criá-lo pelas variáveis de ambiente da API.

- Removidas as variáveis AUTH_ADMIN_EMAIL e AUTH_ADMIN_SENHA do contêiner da API no script e2e/rodar.sh
- Testes no navegador (Playwright) entram com o administrador admin@e2e.local e uma senha fixa de teste (E2E_SENHA), que não depende mais da senha gerada a cada execução
- Sugestão para o usuário avaliar: neste diff não aparece onde o administrador com essa senha é criado nos dados de teste. Vale confirmar se isso já existe ou se vem em outro commit

### 2.14.0 — 14/12/2026

As fotos do Crescimento agora abrem na tela com o login guardado num cookie próprio, em endereço fixo, e esse cookie é apagado ao sair do sistema.

- Fotos do diário do Crescimento abertas com cookie de sessão próprio, gravado ao abrir a tela por POST /v1/crescimento/fotos/sessao, com endereços fixos (sem prazo de validade na URL)
- Removido o campo expiramEm das URLs de foto (FotoUrls); requer a versão da API que já atende às rotas /v1/crescimento/fotos/sessao
- Ao clicar em Sair, o cookie das fotos é apagado por DELETE /v1/crescimento/fotos/sessao (pedido que continua mesmo com a página fechando), sem atrasar a saída
- Login vencido encerra a sessão com o aviso de sempre, sem chamar a API (o cookie das fotos vence junto)
- Se não for possível abrir as fotos, a tela do Crescimento carrega do mesmo jeito, só sem as imagens
- Novos testes unitários para o carregamento da tela, a saída do sistema e o fechamento das fotos
- Teste e2e do Crescimento ampliado: envio de foto no diário, recusa sem login (401) e bloqueio da foto depois de sair

### 2.13.0 — 14/12/2026

Nova tela Ar-condicionado, só para admin, com a situação de cada ar a cada minuto, o esforço do compressor, alertas, consumo em kWh e em reais e o histórico dos últimos 30 dias.

- Nova tela Ar-condicionado (/ar-condicionado), só para admin, no assunto Casa do menu (rótulo curto "Ar" no celular). Sem login, a tela leva para o login.
- Seção Agora com um cartão por ar: temperatura ambiente e ajustada, modo, potência, consumo e custo de hoje, medidor do esforço do compressor e marcação de "sem leitura recente". Logo abaixo, a seção Alertas.
- Aba Todos com o consumo e o custo em 30 dias, a média por dia, a projeção de 30 dias, a tabela "Quem mais consome", o gráfico de consumo (ou horas ligado) por dia e o mapa de % ligado por hora.
- Aba de cada ar com navegação por dia e os gráficos de potência, consumo acumulado, consumo por hora e temperatura ajustada × ambiente, com faixas de compressor no máximo, além do consumo deste ar por dia.
- Campo Potência da etiqueta (W) por ar, que serve de 100% do esforço até haver histórico medido. Deixar vazio apaga o valor.
- A tarifa por kWh pode ser trocada também na tela do ar. A lógica da tarifa saiu do painel da Home e foi para o hook compartilhado useTarifa.
- Usa os endpoints GET /v1/ar-condicionado, /v1/ar-condicionado/dia, /v1/ar-condicionado/dias e /v1/ar-condicionado/horas, e PUT /v1/ar-condicionado/potencia-nominal. A API precisa oferecer esses endpoints.
- Abas das telas passam a rolar para o lado quando não cabem (no celular). Incluídos testes unitários e e2e da nova tela e do controle de acesso.

### 2.12.1 — 14/12/2026

O app instalado no celular passa a ter o ícone com o Tijolo, cores de abertura e da barra que acompanham o tema claro/escuro, e no iPhone a tela deixa de ficar com zoom e cortada depois do login.

- Corrigido o zoom no iPhone ao focar campos com fonte menor que 16px: em telas de toque, os campos de texto (MuiInputBase) passam a usar 16px. Antes, no PWA, o zoom ficava preso e a tela aparecia cortada à direita depois do login. No computador, a fonte continua a mesma do tema.
- Ícones do app (icon-192, icon-512, icon-maskable-512 e apple-touch-icon) trocados pelo mascote Tijolo sobre fundo azul-claro, com ?v=3 no endereço para o aparelho baixar a versão nova.
- Novo script scripts/icones/gerar.mjs, que gera os PNGs dos ícones a partir do public/favicon.svg com o Playwright.
- Barra do navegador e do app instalado com duas cores no index.html (#f8fafd no claro, #131314 no escuro), que seguem o aparelho antes do carregamento e depois a escolha de tema do usuário.
- Manifesto do PWA com background_color e theme_color no fundo do modo claro, no lugar do escuro antigo.
- Novos testes unitários (src/pwa.test.ts e src/styles/theme.test.ts) e e2e para a cor da barra, a fonte de 16px dos campos do login e a ausência de rolagem lateral no celular.

### 2.12.0 — 12/12/2026

O layout passa a seguir o Material 3, com tema claro, escuro ou do sistema, um sino de alertas no topo e uma Agenda com visões de mês, semana e programação.

- Novo tema Claro, Escuro ou Sistema, escolhido no menu da conta e guardado no aparelho (chave casa.tema). Com "Sistema", acompanha o aparelho e a escolha feita em outra aba, e só recarrega quando o app vai para o fundo
- Novo sino de alertas no topo: mostra só os avisos urgentes do Resumo do dia, com número até "9+" e link para a tela de cada um. O Início e o sino usam a mesma leitura dos avisos, que se relê a cada 5 minutos e ao voltar para o app
- Agenda com as visões Mês, Semana e Programação (30 dias), guardadas no endereço (?visao=), com botões Anterior, Próximo e Hoje, troca de período arrastando para o lado e linha de "agora". Abre em Programação no celular e em Mês no computador
- Nova janela de detalhes do item da Agenda, com "Feito", editar e excluir para os compromissos próprios. Contas e eventos do Google abrem só para ver, com o link para a tela ou para o Google. No mês, o número do dia e o "+N mais" abrem a programação a partir daquele dia
- Nova barra do topo no computador, barra de baixo do celular e menu lateral/rail no estilo Material 3, com pílula "tonal" no item ativo e as telas do assunto em pílulas roláveis no celular
- Removida a busca rápida de telas (atalho Ctrl K e botão "Ir para…" na tela Mais)
- Cartões sem borda e com cantos de 16px no Início, Cartões, Mais, Crescimento e Saúde do Servidor. Na aba Discos, cada disco vira um cartão próprio e o resumo do SMART aparece no cabeçalho da seção
- Novos testes unitários (tema, sino, calendário, resumo dos discos) e testes e2e de tema, sino e Agenda

### 2.11.1 — 12/12/2026

Na aba Processos da Saúde do Servidor, o container de cada processo agora fica numa coluna própria, que dá para ordenar, e a tabela passa a rolar para o lado com a barra sempre à vista, inclusive no celular.

- Nova coluna Container na tabela da aba Processos, visível no computador e no celular. Antes o container aparecia como etiqueta junto do comando.
- Ordenação pela coluna Container: começa em ordem crescente, como as outras colunas de texto, e os processos sem container ficam numa das pontas da lista.
- Corrigida a ordenação das colunas de texto quando o valor está vazio: ele deixa de ser comparado como o texto "null".
- Tabela de processos com altura limitada também no celular e barra de rolagem horizontal própria do site, que fica sempre à vista no pé da caixa (inclusive no Chrome do Android).
- Coluna Comando mais larga no celular, com o comando longo cortado por reticências.
- Novo teste e2e (e2e/testes/processos.spec.ts) que confere a coluna Container, a ordenação, a rolagem horizontal e o filtro por container.

### 2.11.0 — 11/12/2026

A aba Pi-hole do Servidor passa a acompanhar o servidor ao vivo: o resumo, o ranking e o registro de consultas se atualizam a cada 2 segundos.

- Resumo e ranking da aba Pi-hole agora atualizados a cada 2 s (antes 30 s e 60 s); domínios, listas, aparelhos e sistema continuam a cada 5 min
- Registro de consultas do Pi-hole agora se atualiza sozinho a cada 2 s e mantém o filtro, mas só na primeira página, para não tirar a pessoa da página em que está
- Erro da atualização automática do registro agora aparece na tela sem apagar a lista que já estava carregada
- Novo controle de ordem dos pedidos (controleDePedidos): a resposta de um pedido antigo não sobrescreve a de um mais novo, e a leitura automática espera a anterior terminar
- Corrigido: a leitura automática não desfaz mais uma ação recente da tela, como pausar o bloqueio
- Período de 2 s agora definido em um só lugar (ATUALIZAR_MS) e usado por Processos e Pi-hole
- Novos testes unitários do controle de pedidos e testes e2e da atualização automática do Pi-hole; o Pi-hole falso dos testes agora guarda o estado do bloqueio

### 2.10.2 — 10/12/2026

A busca de transações dos cartões agora ignora acentos, e o código do front foi simplificado sem mudar o funcionamento das telas.

- Corrigida a busca de transações da Gestão de Cartão: agora ignora acentos nos dois sentidos ("sofa" encontra "sofá" e "PADARÍA" encontra "padaria"), com novo teste cobrindo o caso
- Nova função paraBusca em utils/format, usada na busca rápida de telas (Ctrl K), nas compras da fatura e nas transações; removidas as cópias locais de normalizar
- Cotação do dólar e do euro no painel inicial passou a usar um hook próprio (useCambio), que ignora respostas antigas e já começa em carregando
- Removido o hook genérico useApiData/useCurrencyData, que não era mais usado em outro lugar
- Removida a função dataLocalISO do módulo Crescimento, que estava sem uso

### 2.10.1 — 10/12/2026

A Gestão de Cartão fica mais confiável: avisa quando os filtros não carregam e deixa tentar de novo, mostra as transações em ordem de data e calcula os valores do mês e da projeção sem diferença de centavos.

- Novo aviso na Gestão de Cartão quando anos, meses, categorias ou cartões não carregam, com botão para tentar de novo. Antes, a tela abria com os filtros vazios e sem explicação.
- Transações da tabela e do PDF de gastos do cartão ordenadas pela data da compra, da mais recente para a mais antiga. No mesmo dia, a ordem é pelo nome, sem diferenciar acento nem maiúsculas.
- Tabela de transações volta para a primeira página quando muda o mês, a pessoa, o cartão, a busca, a categoria ou um filtro rápido. No celular, cada linha mostra a data da compra junto com o número da parcela.
- Corrigida a projeção dos próximos meses: os centavos que sobram da divisão ficam na primeira parcela, do mesmo jeito que a API grava.
- Cálculo de total, à vista e parcelado unificado no Resumo, na análise e no PDF, com centavos arredondados. O filtro de categoria agora também encontra categorias cadastradas com espaço sobrando.
- Corrigido o orçamento do mês, que podia ser salvo duas vezes seguidas; e o desfazer cancelamento agora avisa quando não consegue identificar o cartão da compra.
- Nomes lidos pelo leitor de tela nos botões de ação das transações agora vêm sem a marcação de cancelamento.
- Novos testes para filtros e composição das transações, ordenação por data e projeção de parcelas.

### 2.10.0 — 08/12/2026

A tela de login agora lembra o último e-mail usado no aparelho e já leva o cursor para a senha.

- Nova opção "Lembrar meu e-mail neste aparelho" na tela de login, marcada por padrão; desmarcada, o e-mail guardado é apagado ao entrar
- E-mail lembrado já vem preenchido no login e o foco vai direto para o campo Senha; sem e-mail guardado, o foco continua no campo E-mail
- O e-mail fica guardado no navegador (chave casa.ultimoEmail no localStorage), sem espaços nas pontas, e não é apagado ao sair da conta
- Login continua funcionando quando o navegador bloqueia o armazenamento local
- Testes unitários novos para o e-mail lembrado (sessao.test.ts) e testes e2e do login para o preenchimento automático e a opção de não lembrar

### 2.9.16 — 07/12/2026

Correções da revisão: as telas de Energia, Gestão de Cartão e Gestão Financeira passam a avisar quando os dados não puderam ser carregados, em vez de mostrar valores zerados, e respostas antigas não sobrescrevem mais a escolha atual.

- Aviso de erro na tela Energia Solar quando a geração do ano, do mês ou a curva do dia não pôde ser lida, em vez de mostrar 0 kWh
- Aviso de erro com botão de tentar de novo na Gestão de Cartão e na Gestão Financeira (inclusive quando a lista de pessoas falha); a previsão do Futuro mostra uma mensagem quando não pôde ser carregada
- Corrigido: trocar rápido de dia (Energia e Servidor), de ano/mês/pessoa nos filtros de compra ou de pessoa/mês na Gestão Financeira não deixa mais a resposta anterior na tela nem mistura meses
- Corrigido: o PWA aberto de um dia ou mês para o outro passa a usar a data atual no painel do Início e nas faturas do cartão
- Compras canceladas aparecem pelo nome, sem a marcação técnica, no PDF de gastos do cartão e nos avisos do Início
- Corrigido: compromissos que se repetem não contam mais como pendências passadas nos avisos da agenda
- Previsão de 12 meses da Gestão Financeira busca as parcelas do cartão numa única chamada (/compras por período)
- Leitura da geração solar unificada em src/lib/energia.ts, novos testes (energia, dicas, faturas, agenda, formatos) e snapshot da análise trocado por verificações explícitas

### 2.9.15 — 07/12/2026

Agora os centavos das compras parceladas e as contas encerradas antes do fim aparecem com os valores certos no cartão e nos financiamentos.

- Corrigido o extrato da compra: a 1ª parcela fica com os centavos que sobram da divisão (como a API faz) e o valor da compra bate com o total, mostrando "1ª com R$ X a mais" no lugar do aviso de arredondamento
- Corrigido o cancelamento de parcelas: o valor mantido, o que deixa de ser cobrado e o custo real agora contam os centavos da 1ª parcela
- A marcação de compra cancelada passou a guardar o valor original ("[CANCELADA 2/6 DE 100,05]"), assim desfazer o cancelamento devolve o valor exato; as marcações antigas, sem valor, continuam funcionando
- Cancelar de novo uma compra já cancelada agora parte do valor original da compra
- Campo Valor bloqueado na edição de compra cancelada, com aviso para desfazer o cancelamento antes de mudar o valor
- Corrigidos os financiamentos com conta encerrada antes da última parcela: parcelas restantes, saldo, dica de antecipação e diálogo de antecipação contam só até o mês de encerramento, e o card mostra "encerrada na Nª"
- Novos testes para os centavos na 1ª parcela, a marcação com valor e as contas encerradas

### 2.9.14 — 07/12/2026

As abas e o menu de telas no celular passam a ter o mesmo visual em todo o sistema.

- Padronizado no tema o espaçamento das abas no celular (largura mínima zero e margens menores em telas pequenas), em vez de ajustes feitos em cada tela
- Removidos os ajustes próprios das abas nas telas Crescimento e Saúde do Servidor, que agora usam o padrão do tema
- Menu de telas do assunto no celular sempre com ícone em cima e nome embaixo (altura de 56 px), seja qual for o número de telas

### 2.9.13 — 07/12/2026

Ajusta abas e a variação mensal no celular para que nada fique cortado ou espremido, e passa a rodar no commit só os testes de ponta a ponta das áreas alteradas.

- Ajustados os atalhos das telas do assunto no Layout: botões empilhados mais altos, ícone maior e rótulo cortado com reticências em vez de vazar
- Removidas as setas de rolagem das abas no celular nas telas Crescimento e Saúde do Servidor, com abas mais estreitas em telas pequenas
- Corrigido o rodapé do total do mês em Minhas Finanças, com o texto "vs mês anterior" separado do indicador de variação
- Novo arquivo e2e/areas.txt que define quais testes de ponta a ponta rodam conforme os arquivos alterados no commit

### 2.9.12 — 07/12/2026

Ajusta o layout para telas estreitas de celular (iPhone), com textos que quebram em vez de serem cortados, gráficos com eixos mais legíveis e tabelas mais compactas.

- Menu de telas do assunto empilha ícone e nome, com fonte menor, quando há mais de 3 telas.
- Diálogos em tela cheia respeitam as áreas seguras do iPhone (notch e barra inferior), inclusive no visualizador de fotos do Crescimento.
- Novo utilitário de estilo ateLinhas em tokens.ts: textos longos quebram em até 2 linhas com reticências em vez de cortar em uma linha só. Aplicado no Álbum, no "Vem aí" do Crescimento e na descrição das contas na Gestão Financeira.
- Eixo X dos gráficos de Energia, Gestão do Cartão (Evolução mensal e Próximos meses) e Gestão Financeira (Evolução e Futuro) agora pula rótulos quando falta espaço, em vez de sobrepô-los.
- KpiCard e SectionCard ajustados: espaçamento e fonte do rótulo menores no celular, e título e ações quebram de linha com espaço entre elas.
- Diário do Crescimento: filtros quebram em várias linhas em vez de rolar para o lado, e o botão Registrar aparece no topo no celular. Em Vacinas, a situação da dose aparece abaixo da descrição no celular.
- Preços: no celular, a coluna Loja fica escondida e a loja aparece abaixo da fonte. Na composição da Gestão Financeira, os itens do grupo aparecem em uma linha própria.
- Tabela de resumo do Histórico do dia (Servidor) com espaçamento interno menor e valores sem quebra de linha.

### 2.9.11 — 07/12/2026

Mais testes de unidade para os cálculos de Finanças e para a formatação do Crescimento, sem mudança no comportamento do sistema.

- Testes do extrato de compra (extratoCompra): data de cada parcela com virada de ano e fim de mês, situação das parcelas (cobrada, neste mês, a cobrar, cancelada), centavos de arredondamento e compras canceladas
- Testes dos próximos meses (proximosMeses): total por mês, valor comprometido, média, mês mais pesado, mês em que não sobram parcelas e compras que terminam
- Testes da projeção futura (futuro): 12 meses seguintes com contas, parcelas e sobra, e o caso sem renda informada
- Testes da formatação do Crescimento (formato): datas curta e longa, dias por extenso, peso, altura, percentil, ganho de peso, idade em meses e anos, e leitura de campos numéricos com vírgula ou ponto

### 2.9.10 — 07/12/2026

Reforçados os cabeçalhos de segurança do nginx que serve a interface.

- Removido 'unsafe-inline' de script-src na Content-Security-Policy, que agora só aceita scripts do próprio domínio
- Novo cabeçalho Permissions-Policy que bloqueia câmera, microfone, geolocalização, pagamento e USB
- X-XSS-Protection alterado para "0", desligando o filtro antigo dos navegadores, que já não é recomendado
- Versão do nginx ocultada nas respostas (server_tokens off)
- Cabeçalhos alterados em todos os blocos: página, service worker/manifest, arquivos estáticos e nível server

### 2.9.9 — 07/12/2026

Ajuste no build para eliminar o aviso do Vite ao ler a versão do sistema no package.json, sem mudar o comportamento.

- Corrigida a leitura da versão no vite.config.ts: o package.json agora é importado como JSON (import com `with { type: 'json' }`), o que elimina o aviso do Vite durante o build
- Mantida a constante `__VERSAO__` com o mesmo valor, sem mudança visível para quem usa o sistema

### 2.9.8 — 07/12/2026

No celular, as dicas dos botões não abrem mais sozinhas ao tocar e não ficam por cima do que aparece depois, como o "Desfazer" dos avisos.

- Novo componente Dica (src/components/ui/Dica.tsx): a dica abre ao passar o mouse ou com o foco do teclado só em aparelhos com mouse; no celular abre só ao segurar o dedo
- Corrigida a dica que abria com um simples toque no celular e cobria o aviso com "Desfazer" logo depois da ação
- Dica adotada no menu lateral, no menu recolhido, no menu do usuário e no botão flutuante de ação
- Dica adotada em Finanças: tabela de transações, contas, filtros, cartões, resumo das faturas e orçamento mensal do cartão
- Dica adotada no Crescimento (fotos, diário e visualizador de exames), na Agenda, em Passagens, Pessoas, Câmbio do Início e Servidor (processos e telas do Pi-hole)
- Agenda passou a usar a mesma Dica no lugar do ajuste próprio que só abria com mouse

### 2.9.7 — 07/12/2026

Reorganização interna da análise de finanças e do painel do Início em módulos menores e testados, sem mudança no que aparece nas telas.

- Dividido o arquivo da análise de finanças (src/lib/financas/analise.ts) em módulos separados: gastos, projeção, saúde financeira, dicas, simulação de compra, formatação e tipos
- Mantida a mesma interface pública da análise (calcularAnalise e simularCompra), agora exportadas por src/lib/financas/analise/index.ts
- Separada do hook useDashboardData a lógica do painel do Início em src/views/Home/painel: geração solar, histórico FIPE, tarifa de energia e avisos do dia
- Novos testes de snapshot da análise de finanças cobrindo um mês típico e cenários sem orçamento e sem compras
- Novos testes de unidade para a montagem dos dados solares, do histórico FIPE e dos avisos do painel do Início

### 2.9.6 — 07/12/2026

Esta versão traz testes de unidade com Vitest para as regras de finanças e os avisos da tela inicial, e na Agenda as dicas dos botões Editar e Excluir deixam de aparecer no toque.

- Testes de unidade com Vitest: novo script `npm run test` (no fuso America/Sao_Paulo), incluído no `npm run check`, e configuração `test` no vite.config.ts
- Testes do cálculo de parcelas, do cancelamento e da reversão de compras parceladas e da simulação de compra (`simularCompra`)
- Testes da visão mensal de finanças: situação das contas, totais, fatura do cartão, série de 12 meses, financiamentos e dicas
- Testes dos avisos da tela inicial: ordem por prioridade, contas atrasadas ou perto do vencimento, fatura em aberto e botão Paguei
- Funções em src/test/fabricas.ts que montam lançamentos, contas e parcelas de exemplo para os testes
- Corrigido na Agenda: as dicas dos botões Editar e Excluir só aparecem com mouse, e não mais ao tocar no celular
- Node.js mínimo do projeto passou de 20.19 para 22.12
- e2e: a API de teste recebe a variável `ERROS_TELA_ARQUIVO`

### 2.9.5 — 06/12/2026

Esta versão atualiza dependências e deixa os testes e2e com datas estáveis, sem mudar nada para quem usa o sistema.

- Atualizada a dependência dompurify no package-lock.json (versão resolvida 3.5.1)
- Corrigido o fuso dos testes e2e: o container do Playwright em e2e/rodar.sh agora roda com TZ=America/Sao_Paulo, o mesmo timezoneId do navegador, para que as datas calculadas no Node batam com as da tela

### 2.9.4 — 06/12/2026

As tabelas do sistema agora têm nome acessível, o que ajuda quem usa leitor de tela a saber o que cada tabela mostra.

- Nome acessível (aria-label) nas tabelas de Finanças: transações, que usam o título da seção, e contas do mês ("Contas de <mês>")
- Nome acessível na tabela de Pessoas cadastradas
- Nome acessível na tabela de Estatísticas diárias da Saúde do Servidor
- Nome acessível nas tabelas do Pi-hole: Aparelhos da rede, Domínios permitidos e bloqueados, Listas de bloqueio e Registro de consultas

### 2.9.3 — 06/12/2026

Reorganização interna do código das telas, sem mudanças de funcionalidade para quem usa o sistema.

- Layout dividido em componentes próprios: Menu, Rail e Celular (navegação no celular)
- Telas Início e Exames do Crescimento divididas em partes menores (Capa, Medidas, Vem Aí, Vamos Brincar, ExameDialog e VisualizadorExame)
- Faturas do Cartão divididas nos blocos Resumo, Compras e Estornos
- Página inicial reorganizada: Câmbio, Resumo do Dia e Solar Hoje em arquivos próprios, e os avisos separados por assunto (agenda, finanças, crescimento, monitoramento e servidor)
- Abas Host, Internet e Ventilação da Saúde do Servidor divididas em seções menores
- Tipos do servidor separados por assunto (discos, host, internet, processos e ventilação)
- Cor fixa do texto no visor do Início do Crescimento trocada por cor do tema

### 2.9.2 — 06/12/2026

As tabelas de Passagens e Preços passam a usar o componente comum de tabela, e cores fixas espalhadas pelo código foram trocadas pelos tokens do tema, inclusive no Crescimento.

- Nova opção ariaLabel no DataTable para dar nome à tabela (e à lista no celular) para leitores de tela
- Tabela "Preços por trecho" de Passagens agora usa o DataTable, mantendo a linha própria no celular e o botão de ver todos os trechos
- Tabelas "Alertas enviados" de Passagens e Preços migradas para o DataTable, com paginação e visualização em cartões no celular
- Novos tokens visor e sombraTinta no estilo do Crescimento, usados no visualizador de fotos, no Álbum, no Diário, no carrossel e no cartão de compartilhar
- Cores fixas trocadas por tokens do tema no mascote Tijolo, nos cartões de crédito, na Agenda, na Evolução e nos Financiamentos da Gestão Financeira

### 2.9.1 — 06/12/2026

As tabelas do Pi-hole ficam mais fáceis de ler no celular, com um cartão por linha, e as grades das telas passam a usar um componente comum.

- Tabelas do Pi-hole (Registro de consultas, Aparelhos, Domínios e Listas) passam a usar o DataTable comum: compactas, 20 linhas por página e, no celular, um cartão por linha com os detalhes embaixo e o botão de ação ao lado
- Registro de consultas do Pi-hole com paginação feita no servidor pelo DataTable; removidos os antigos Paginacao e paginas.ts, substituídos por tabela.ts e CartaoDaLinha
- DataTable com novas opções: linhas compactas (dense), estilo por coluna (cellSx), paginação vinda do servidor (serverPagination) e total da página no formato brasileiro; o rodapé some quando não há o que paginar
- Novo componente Grade (colunas iguais por tamanho de tela) no lugar das grades CSS repetidas em Finanças, Cartões, Agenda, Energia, Servidor, Crescimento, Veículos, Passagens, Login e Início
- Colunas das grades podem encolher (minmax(0, 1fr)): textos longos quebram em vez de alargar a tela, inclusive nos formulários e listas do Crescimento
- Função comErro passa a ficar em services/api.ts e é usada por todos os serviços, no lugar das cópias repetidas
- Teste e2e do registro de consultas do Pi-hole ajustado para conferir os cartões no celular e a tabela no computador

### 2.9.0 — 06/12/2026

Filtros e abas ficam guardados no endereço, a Agenda ganha compromissos que se repetem, as exclusões passam a ter "Desfazer" e o Início ganha atalhos para pagar contas e pausar o Pi-hole.

- Filtros e abas guardados no endereço (?ano=, ?mes=, ?aba=): Gestão de Cartão (mês, pessoa e busca), Gestão Financeira (ano, mês e aba de análise) e Energia voltam no mesmo ponto ao recarregar ou compartilhar o link
- Compromissos que se repetem na Agenda (toda semana, todo mês ou todo ano), com data final opcional e sem a caixinha de feito; depende de a API aceitar os campos repeticao e repetirAte
- Exclusão com "Desfazer" na Agenda e nos domínios do Pi-hole: o item some na hora e só é apagado na API quando o aviso fecha; ao fechar o app o pedido vai com keepalive
- Tarifa da energia gravada na API (GET/PUT /v1/geracao-solar/tarifa) e válida em todos os aparelhos; a tarifa que só existia no navegador é enviada uma vez e, se a gravação falhar, volta ao valor anterior
- Início: conta que vence hoje vira aviso com o botão "Paguei" (mais de 3 viram um aviso só, com o total) e novo atalho do Pi-hole para pausar o bloqueio por 5 min ou ligá-lo de novo
- Agenda e outras telas leem os dados de novo quando a pessoa volta ao app depois de pelo menos 2 minutos fora
- Gestão de Cartão aplica o filtro sem botão de buscar e Energia troca de mês pelas setas; Gestão Financeira abre nas contas do mês
- Peças comuns novas (AbasDaTela, AcoesDaLinha, BarrasPorMes, LegendaGrafico, DicaGrafico), botões de paginação em português e novos testes e2e de usabilidade, filtros na URL e contas do Início

### 2.8.0 — 06/12/2026

As telas Preços e Passagens ganham um resumo "Vale olhar agora" no topo e uma tabela de trechos mais enxuta. Preços, Passagens e Carros passam a usar os mesmos componentes de cartão, menu, gráfico e formulário.

- Novo bloco "Vale olhar agora" no topo de Preços e Passagens: lista os produtos e rotas que estão no preço-alvo ou abaixo da média pela queda configurada. Um clique rola a tela até o cartão.
- Passagens: a tabela e o gráfico de cada rota mostram de início só os 5 trechos mais baratos, com o botão "Ver todos os N trechos". No celular, a tabela vira uma lista compacta com preço, datas, companhia, escalas, menor preço e média.
- Botão flutuante para cadastrar ("Novo produto", "Nova rota", "Novo carro") no lugar do botão do cabeçalho. Os avisos de salvo, pausado e excluído e os erros ao pausar passam a aparecer como notificação (toast), e não mais como alerta na página.
- Novos componentes de monitoramento em src/components/monitoramento: GraficoDePrecos, ResumoDePrecos, MenuDoMonitorado, CartaoMonitorado/ListaDeMonitorados/ListaDePausados, PeriodoEAtualizar e o hook usePainelDoRobo, que lê o período escolhido e relê a cada 5 minutos. Preços e Passagens passam a usar esses componentes.
- Novos componentes de interface: AcoesDoDialogo, BotaoComEspera, MenuDeAcoes, FichaDeCampos, Destaques e CorpoDaTela/Secoes. Os formulários de rota, produto e carro e o menu ⋮ dos carros passam a usar esses componentes.
- Leitura de números digitados (inteiro e reais) movida de FormRota para src/utils/numeroDigitado.ts. Novas funções dateToISO e formatDateTimeBR em src/utils/format.ts, que agora mostra "—" quando a data é inválida.
- Tema: Stack passa a usar useFlexGap por padrão. Vários contêineres em flex foram trocados por Stack.
- Removida a etiqueta "Monitorando"/"Pausada" do cabeçalho dos cartões de produto e de rota.

### 2.7.1 — 05/12/2026

O ícone da aba do navegador passa a mostrar o Tijolo, o mascote da casa.

- Novo favicon com o Tijolo, mascote da casa, em versão vetorial (public/favicon.svg) para navegadores compatíveis
- Atualizado o public/favicon.ico com o novo desenho, mantido como alternativa para navegadores sem suporte a SVG
- Incluído o parâmetro de versão (?v=2) nos links do ícone no index.html, para o navegador não continuar mostrando o ícone antigo guardado em cache

### 2.7.0 — 05/12/2026

Nova aba Pi-hole na tela Servidor, para acompanhar e controlar o bloqueio de anúncios e o DNS da rede pelo sistema.

- Nova aba Pi-hole na tela Servidor (/servidor?aba=pihole), que entra no botão Atualizar da tela como as abas Internet e Ventilação
- Visão geral com a situação do bloqueio, consultas e bloqueadas nas últimas 24 h, aparelhos usando, servidores DNS de destino, respostas por situação e tipos de consulta
- Controle do bloqueio: pausar por um tempo ou desligar e religar, atualizar as listas de bloqueio e reiniciar o DNS, com confirmação antes de agir
- Ranking dos domínios mais consultados, mais bloqueados e aparelhos que mais consultam, com atalho para abrir o registro já filtrado
- Registro de consultas paginado, com filtros por domínio, aparelho (IP), situação e tipo, e atalho para permitir ou bloquear o domínio
- Listas de aparelhos da rede, de domínios permitidos e bloqueados (domínio exato ou expressão regular) e de listas de bloqueio, com opções para adicionar, ativar/desativar e remover
- Seção Sistema com as versões instaladas, uso da máquina e do pihole-FTL e os avisos do Pi-hole, que podem ser apagados
- Usa os endpoints /v1/servidor/pihole/* (resumo, ranking, consultas, aparelhos, sistema, bloqueio, listas, dominios, mensagens, dns/reiniciar), que o backend precisa oferecer; testes e2e com um Pi-hole falso

### 2.6.0 — 03/12/2026

A Agenda agora permite marcar compromissos de vários dias, como férias e viagens, que aparecem em todos os dias do período no calendário.

- Nova opção "Vários dias (férias, viagem...)" no diálogo Marcar compromisso, com campos Primeiro dia e Último dia, contagem de dias e validação de que o último dia vem depois do primeiro
- Novo campo dataFim nos tipos ItemAgenda e CompromissoInput, enviado à API ao criar e editar compromissos (null para compromissos de um dia só)
- Compromissos de vários dias ficam sem hora; no alerta do Telegram só aparecem as opções no dia e na véspera, e o aviso sai no primeiro dia
- Calendário mostra o compromisso em cada dia do período, limitado ao mês exibido
- Lista do dia mostra o período (ex.: 01/07 a 12/07 (12 dias)) e a situação "em andamento" ou "terminou…"; a confirmação de exclusão também mostra o período
- Avisos da Home só consideram passado o compromisso de vários dias depois do último dia
- Novo teste e2e (e2e/testes/agenda.spec.ts) que cria, confere e exclui um período de férias

### 2.5.0 — 03/12/2026

Nas faturas dos cartões agora dá para marcar a fatura como paga e ver os estornos à parte. A lista de cartões passou a mostrar cada cartão como um cartão visual.

- Novo botão "Marcar como paga" / "Desmarcar pagamento" no resumo da fatura, que chama o endpoint PUT /v1/cartoes/{id}/faturas/{ano}/{mes} (o casa-api precisa estar numa versão que tenha esse endpoint e os campos paga e dataPagamento nas faturas)
- Novos selos de situação da fatura: "Paga em dd/mm/aaaa", "Em aberto" e "A vencer"; no gráfico do ano, as faturas pagas aparecem em verde
- Novo quadro Estornos ao lado do resumo da fatura, com o total e a quantidade de estornos já descontados
- Estornos destacados em verde na lista de compras da fatura, com novo filtro "Estornos"
- Novo filtro rápido "Estornos" na tabela de transações das Finanças
- Compras da fatura ordenadas da mais recente para a mais antiga
- Tela Cartões redesenhada: a tabela virou uma grade de cartões visuais coloridos, com o dia de vencimento e os botões de editar e excluir; a contagem de compras não aparece mais
- Teste e2e de cartões ampliado para marcar e desmarcar o pagamento da fatura

### 2.4.0 — 03/12/2026

A tela Cartões agora mostra as faturas de cada cartão por mês de vencimento, com o total da fatura, um gráfico do ano e a lista de compras com filtros.

- Nova janela Faturas na tela Cartões: abre ao clicar no nome do cartão ou no novo botão "Ver faturas" da linha
- Resumo da fatura escolhida com valor, quantidade de parcelas, data de vencimento (a partir do dia de vencimento do cartão), selos "Mês atual"/"A vencer" e total por pessoa
- Gráfico de barras com as faturas dos 12 meses do ano, troca de ano e seleção do mês por clique; abre no mês atual ou na próxima fatura
- Lista das compras da fatura com busca por produto ou pessoa, filtro Todas/Parceladas/À vista, filtro por pessoa, botão Limpar filtros e paginação
- Cada compra mostra a data da compra, o valor da parcela e o andamento do parcelamento (ex.: 1/3) ou "à vista"
- Consumo do endpoint GET /v1/cartoes/{id}/faturas do casa-api, que precisa estar publicado no servidor
- Novo teste E2E cartoes.spec.ts cobrindo faturas, filtros e troca de mês

### 2.3.0 — 03/12/2026

A Agenda agora se conecta ao Google Agenda: traz para a casa os eventos e os feriados da conta Google e mostra na tela inicial os de hoje e amanhã.

- Nova seção Google Agenda nas configurações da Agenda, com os botões Conectar Google, Concluir (colando o endereço da página 127.0.0.1 que aparece depois de autorizar), Sincronizar agora, Conectar de novo e Desconectar
- Mostrados na mesma seção a conta conectada, a hora da última sincronização e os erros da ligação, além de um aviso quando o Google Agenda ainda não foi configurado no servidor
- Novos tipos de item na Agenda: Google Agenda e Feriado, cada um com cor e nome próprios
- Eventos vindos do Google trazem o link Abrir no Google, que abre o evento em outra aba
- Novos avisos na tela inicial para eventos do Google Agenda de hoje e de amanhã e para feriados e datas comemorativas dos próximos dias
- Front-end passa a chamar os endpoints GET/DELETE /v1/agenda/google, POST /v1/agenda/google/conexao, POST /v1/agenda/google/conexao/concluir e POST /v1/agenda/google/sincronizacao; a integração só funciona com um backend que tenha esses endpoints e o Google configurado no servidor

### 2.2.0 — 03/12/2026

Nova tela Cartões, na Administração, para cadastrar os cartões e o dia de vencimento da fatura de cada um, que passa a ser usado na agenda.

- Nova tela Cartões (/cartoes) na Administração, só para administradores: lista os cartões com o vencimento da fatura e o número de compras, e permite cadastrar, editar e excluir (a exclusão fica bloqueada para cartão que tem compras)
- Novo item Cartões no menu da Administração
- Tela consome os endpoints GET/POST /v1/cartoes e PUT/DELETE /v1/cartoes/{id}, que precisam estar publicados na API do servidor
- Dia de vencimento da fatura agora fica no cadastro de cada cartão: a fatura de cada cartão entra na agenda nesse dia, e cartão sem o dia fica fora da agenda
- Removido o campo Dia de vencimento da fatura da configuração da Agenda (o campo diaVencimentoFatura saiu da configuração enviada à API), que agora trata só dos alertas no Telegram
- Categoria passou a ser obrigatória ao salvar, cancelar ou reverter o cancelamento de uma compra; saiu a opção Sem categoria

### 2.1.0 — 03/12/2026

Nova tela Agenda em Família, que junta num calendário os compromissos, contas, fatura e datas das crianças, com alertas no Telegram e avisos no Início que podem ser resolvidos ali mesmo.

- Nova tela Agenda (/agenda) em Família, com calendário mensal, legenda por tipo (compromisso, conta, fatura, consulta, vacina, mêsversário) e lista do dia escolhido com link para a tela de origem
- Compromissos próprios: marcar, editar, excluir e marcar como feito, com hora, local, observação e alerta no Telegram (na hora, 1 hora antes, no dia ou na véspera)
- Configuração da agenda com o id do chat do Telegram, botão de mensagem de teste e o dia de vencimento da fatura do cartão
- Endpoints consumidos: GET /v1/agenda, POST/GET/PUT/DELETE /v1/agenda/compromissos, POST/DELETE /v1/agenda/compromissos/{id}/concluido, GET/PUT /v1/agenda/configuracao e POST /v1/agenda/configuracao/teste-telegram. Precisam existir no backend
- Botão Família da barra de baixo no celular agora abre a Agenda primeiro, antes de Crescimento
- Avisos da Agenda no Resumo do dia do Início: compromissos de hoje e amanhã, os da semana, os que passaram sem marcar como feito e o mêsversário do dia
- Caixinha nos avisos do Início para resolver ali mesmo: “Feito” nos compromissos de hoje e “Já foi realizada” na consulta do dia para quem pode editar (POST /v1/criancas/{id}/retornos/{data}/realizado)
- Teste e2e de layout ajustado para a nova tela inicial de Família

### 2.0.2 — 02/12/2026

O Resumo do dia na Home passa a destacar com o selo "atenção" só os avisos que pedem ação imediata.

- Novo selo "atenção" no Resumo do dia da Home para avisos de prioridade urgente
- Contas a vencer passam a ser urgentes só quando vencem hoje ou amanhã. As mais distantes ficam como acompanhamento
- Consultas do Crescimento marcadas para hoje ou amanhã aparecem agora em destaque (tom de alerta)

### 2.0.1 — 02/12/2026

O cartão Atualizações da Saúde do Servidor agora mostra as imagens Docker em uso que têm versão nova no registro, junto com a data da última verificação e o motivo quando ela falha.

- Item "Imagens Docker novas (7 dias)" do cartão Atualizações (tela Servidor > Host) trocado por "Imagens Docker desatualizadas", que lista as imagens em uso com versão nova no registro.
- Dica do item com a data da última verificação que deu certo, ou "Ainda não verificadas".
- Aviso "não verificado" (em amarelo) com o motivo quando a verificação das imagens falha, por exemplo registro sem resposta ou limite de pulls.
- Tipo ServidorHost: campo imagensNovas7d removido; novos campos opcionais imagensDesatualizadas, imagensVerificadasEm e imagensErro.
- O host precisa rodar o script de coleta novo, que envia esses campos; com o script antigo, o item mostra "—" e "Ainda não verificadas".

### 2.0.0 — 02/12/2026

A tela Servidor deixa de ter a aba Containers, e o monitoramento passa a mostrar só o host (Agora, Discos, Ventilação, Processos, Sistema e Histórico).

- Removida a aba Containers da tela Servidor, com as seções "Agora" (tabela de containers Docker com situação, CPU, memória, rede, disco e processos) e "do dia" (gráficos de CPU e memória por container e a tabela "Containers no dia").
- Removido o componente src/views/Servidor/Containers.tsx (ContainersAgora e ContainersDia), além de HistoricoContainers em HistoricoDia.tsx.
- Removida a função situacaoContainer de formatos.ts.
- Removidos os tipos SaudeContainer, ServidorContainer, ContainerDia e SerieContainer, e também os campos containers de ServidorAgora e containers/serieContainers de ServidorDia: o front deixa de ler esses dados da API.

### 1.8.1 — 02/12/2026

Os testes e2e agora apagam sozinhos os containers e as redes que rodadas antigas deixaram para trás, e também limpam tudo quando são interrompidos.

- Containers e rede de cada rodada do e2e (e2e/rodar.sh) recebem o rótulo casa-e2e com a hora de início, usado para achar o que ficou para trás sem depender do nome
- Limpeza automática, no início de cada rodada, dos containers e redes de rodadas com mais de 2 horas (E2E_MANTER=1 esquecido, kill -9, reboot); rodadas em andamento ficam
- Nova variável opcional E2E_VELHA_SEGUNDOS (padrão 7200) para ajustar a partir de quando uma rodada é considerada velha
- Limpeza garantida também quando o terminal fecha ou o processo recebe Ctrl+C ou TERM (sinais HUP, INT e TERM)
- Com E2E_MANTER=1, o script mostra o comando para apagar os containers e a rede quando o usuário terminar

### 1.8.0 — 02/12/2026

A tela Servidor ganha a aba Processos, no estilo do htop, que mostra os processos do host com atualização a cada 2 segundos, e a aba Agora ficou mais enxuta.

- Nova aba Processos na tela Servidor (entre Ventilação e Containers), com uso de cada núcleo, memória, swap, buffers/cache, carga, total de processos/threads e tempo ligado.
- Tabela de processos ordenável por PID, usuário, CPU%, MEM%, RES, tempo de CPU, estado e comando, com o container de cada processo, a linha de comando completa ao passar o mouse e a explicação do estado (R, S, D, Z…).
- Filtro por nome, comando, usuário, container ou PID, opção para mostrar as threads do kernel, botão Pausar/Continuar e lista limitada aos 60 primeiros, com a opção de mostrar todos.
- Atualização automática a cada 2 s que ignora respostas atrasadas e não muda a tela enquanto está pausada; no celular aparecem só as colunas CPU%, MEM% e Comando.
- Consumo do endpoint GET /v1/servidor/processos, que precisa já estar publicado na API do servidor para a aba funcionar.
- Aba Agora: os cartões Núcleos e Discos saíram (o uso por núcleo agora fica na aba Processos e os discos na aba Discos), e o cartão de CPU passou a mostrar a faixa de frequência dos núcleos em MHz.

### 1.7.0 — 02/12/2026

Esta versão guarda no servidor a renda e o orçamento do cartão, com o valor base no cadastro da pessoa. Também deixa Energia Solar, FIPE e câmbio só para o admin, corrige o travamento dos gráficos no Safari e avisa quando sai uma versão nova do sistema.

- Novos campos "Renda líquida mensal" e "Orçamento mensal do cartão" no cadastro de Pessoas. Eles são a base da Gestão financeira e da Gestão de Cartão, e cada mês pode ter um valor próprio.
- Orçamento do cartão agora guardado no servidor (GET/PUT /v1/orcamentos-cartao/{ano}/{mes}?pessoaId=), seguindo a mesma regra da renda: valor do mês, herdado do mês anterior ou do cadastro. O valor que estava salvo só no navegador deixa de ser usado.
- Avisos "Do cadastro" e "Mesmo do mês anterior" nos campos de renda e de orçamento. Apagar o valor do mês volta a usar o do cadastro, e o campo de orçamento fica desativado quando não há uma pessoa escolhida.
- Energia Solar (menu e rota /energia), o cartão de geração solar, a economia solar, a FIPE e o câmbio do Início agora aparecem só para o admin. Para os outros usuários esses dados nem são buscados.
- Corrigido o erro React #185 no Safari: os gráficos entravam em ciclo de redimensionamento por causa da animação de entrada com scale e do gráfico solar dentro da grade.
- Nova tela de "versão nova do sistema": quando um arquivo do build anterior some depois do deploy, a página recarrega sozinha (sem repetir em loop). Os erros que derrubam a tela vão para POST /v1/erros-tela com a versão do build (`__VERSAO__`) e mostram a mensagem do erro.
- Dicas (tooltips) do MUI e dos gráficos com o mesmo estilo em todo o sistema e contraste corrigido: antes o texto ficava claro sobre fundo branco e a cor de algumas séries sumia.
- Depende da casa-api com os endpoints /v1/orcamentos-cartao e /v1/erros-tela e com os campos renda e orcamentoCartao em /v1/pessoas. Novos testes e2e cobrem o acesso de um usuário comum e o orçamento do cartão.

### 1.6.1 — 01/12/2026

O Início ficou mais compacto: o cartão de geração solar de hoje virou uma faixa horizontal e o Resumo do dia passou a ocupar a largura toda, em duas colunas.

- Cartão "Geração solar hoje" do Início em formato de faixa compacta: total do dia, curva de potência menor e detalhes (pico e potência atual) lado a lado no computador, empilhados no celular
- Comparação com a média do mês mostrada dentro do próprio indicador de tendência ("vs média" no celular)
- Sem leituras de potência no dia, o cartão solar vira uma faixa curta com aviso e, se já houver, a geração acumulada até agora
- Novo botão "Tentar de novo" no cartão solar quando a geração de hoje não carrega
- No celular, o eixo de horários do gráfico foi ocultado e o botão passou a se chamar "Ver mais"
- Resumo do dia abaixo do cartão solar, ocupando a largura toda e com os avisos em duas colunas em telas grandes

### 1.6.0 — 01/12/2026

O sistema ganha o Tijolo, mascote da casa que muda de humor e aparece no carregamento, nos erros, nas listas vazias e na Home. Também chegam a nova barra de navegação do celular, uma comemoração ao pagar contas e mais animações.

- Novo mascote Tijolo, uma casinha animada com cinco humores (feliz, comemorando, pensando, preocupado e dormindo). Ele substitui o logo no menu e na tela de Login e, no Login, reage ao envio e ao erro.
- Nova saudação na Home: o Tijolo comenta o dia em um balão de fala, mostrando os avisos urgentes, as conquistas ou a mensagem de que está tudo em dia.
- Novos componentes de carregamento (Carregando) e de erro com o botão "Tentar de novo" (AvisoErro). Eles passam a ser usados no Crescimento, em Passagens, Preços, Carros, na Gestão Financeira e no extrato de financiamento.
- Estados vazios (EmptyState) agora mostram o mascote. Passam a usá-los o extrato de parcelas, os Próximos meses do cartão, as Curvas e a lista de crianças do Crescimento.
- Nova comemoração com confete e o mascote ao marcar uma conta ou uma fatura como paga na Gestão Financeira.
- Barra de navegação do celular redesenhada: fica flutuante, com cantos arredondados e um destaque que desliza até o assunto aberto. O botão flutuante e o espaço no fim das páginas foram ajustados a ela.
- Cabeçalho do Crescimento passa a usar o PageHeader, com o avatar da criança. A tela Mais mostra os ícones na cor de cada assunto.
- Novas animações: entrada em cascata nos cartões e listas, cartões que sobem ao passar o mouse e novos efeitos no tema. Todas continuam desligadas quando o sistema pede para reduzir o movimento.

### 1.5.0 — 01/12/2026

A tela de Energia ganha um gráfico que compara a geração solar mês a mês entre os anos.

- Novo gráfico "Comparativo entre anos" na tela de Energia: uma linha por ano com os kWh gerados em cada mês, para até 5 anos a partir de 2024.
- Legenda com o total de kWh gerados em cada ano. Anos sem geração registrada ficam de fora.
- Dica ao passar o mouse com a geração do mês em cada ano e a variação percentual em relação ao ano anterior.
- Filtro de ano da Energia agora começa em 2024 (antes começava em 2025).
- Leitura da geração mensal da API reaproveitada entre o contexto e o novo gráfico, ignorando meses inválidos.

### 1.4.0 — 01/12/2026

Na Gestão de Cartão, agora dá para abrir o extrato de uma compra parcelada e ver todas as parcelas: as já cobradas, a deste mês, as que faltam e as canceladas.

- Novo extrato da compra parcelada na Gestão de Cartão. Ele abre ao clicar no nome da compra, no novo botão "Ver todas as parcelas" ou no item "Ver parcelas" do menu no celular.
- O extrato mostra o valor da compra, o que já foi cobrado, o que foi cancelado e o que falta cobrar, além do eventual arredondamento dos centavos.
- Cada parcela aparece com a fatura (mês/ano) e a data em que cai, separada por ano. A lista abre no mês atual e tem filtros Todas, Cobradas, A cobrar e Canceladas.
- Nas compras canceladas, o extrato mostra em qual parcela a compra parou e quando ela terminaria.
- Corpo do extrato reaproveitado entre financiamento e cartão (componente ExtratoParcelas). No extrato de financiamento, filtros sem nenhuma parcela deixam de aparecer.
- Novo teste e2e da Gestão de Cartão para o extrato de uma compra em 3 parcelas, incluindo o filtro "A cobrar".

### 1.3.0 — 01/12/2026

Esta versão traz a nova tela Preços, para monitorar produtos; a antecipação e o extrato de parcelas nos financiamentos; e uma tela inicial com o resumo das suas finanças e avisos de todos os módulos.

- Nova tela Preços (/precos, só para administrador), no menu: cadastro, edição, pausa e exclusão dos produtos monitorados pelo robô de preços. Cada produto tem termo de busca, palavras obrigatórias e proibidas, preço-alvo, preço mínimo e queda percentual para alerta. A tela mostra gráfico do histórico, melhor oferta de cada fonte, alertas enviados no Telegram e produtos pausados. Usa os endpoints GET /v1/precos, POST /v1/precos/produtos e PUT/DELETE /v1/precos/produtos/{id}, que precisam já estar disponíveis na API.
- Nova ação Antecipar parcelas nos Financiamentos da Gestão Financeira: dá baixa nas últimas parcelas e permite registrar, se quiser, o valor pago com desconto como gasto do mês. Também é possível desfazer a antecipação. Usa POST/DELETE /v1/contas/{id}/antecipacao.
- Novo extrato do financiamento, que abre ao clicar no card: mostra todas as parcelas por ano com a situação de cada uma (paga, antecipada, atrasada, a vencer ou encerrada), os totais, uma barra de progresso, filtros e o fim previsto no contrato. Usa GET /v1/contas/{id}/extrato.
- Ajustados os cálculos de financiamentos para considerar as parcelas antecipadas: o saldo restante, a última parcela, o insight de parcelas que terminam e a dica de antecipar.
- Gestão Financeira e Gestão de Cartão passam a abrir no mês seguinte ao atual.
- Novo quadro Minhas finanças na tela inicial, com total do mês, fatura do cartão, valor a pagar e sobra do mês que vem.
- Resumo do dia reformulado: reúne avisos de finanças (contas atrasadas, fatura em aberto), servidor, internet, passagens, preços e Crescimento, ordenados por prioridade e com link para a tela de cada um. Mostra 6 avisos e tem o botão Mostrar mais.
- Novos testes e2e da antecipação de parcelas e extrato do financiamento e do fluxo de produtos da tela Preços.

### 1.2.0 — 30/11/2026

Nova tela Carros, onde o administrador cadastra os carros da casa pesquisando na tabela FIPE, preenche a ficha técnica e acompanha o histórico de valores.

- Nova tela Carros (/carros, só para administradores) no grupo Casa do menu: cartões com valor FIPE, variação em 12 meses, ano-modelo, dados da FIPE, ficha técnica e gráfico do histórico mensal.
- Cadastro e edição de carro com pesquisa na FIPE por marca, modelo e ano-modelo ou direto pelo código FIPE, além de nome do carro e ficha técnica opcional (placa, cor, quilometragem, motor, potência, câmbio, consumo e observações) com validação dos campos.
- Exclusão de carro com confirmação: o carro deixa de ser monitorado, mas o histórico de valores continua guardado.
- Front passa a usar os endpoints /v1/veiculos (GET, POST, PUT e DELETE /v1/veiculos/{id}) e /v1/veiculos/fipe/... (marcas, modelos, anos e consulta por código); a casa-api publicada no servidor precisa ter esses endpoints.
- Card Carro · FIPE do Início passa a mostrar o primeiro carro cadastrado em /v1/veiculos, sem a consulta direta à API pública da FIPE e sem o código FIPE fixo no código; sem carro cadastrado, mostra o aviso para cadastrar em Casa › Carros.
- Removidos o endpoint antigo /v1/carros/{codigoFipe} do front, o hook useFipeData e o tipo FipeData.
- Novo teste e2e carros.spec.ts (pesquisa na FIPE, cadastro, edição e exclusão) usando uma tabela FIPE falsa no nginx (e2e/fipe/nginx.conf); o rodar.sh sobe esse container e passa FIPE_URL para a API.

### 1.1.2 — 30/11/2026

Teste automatizado de ponta a ponta para a exportação do PDF da Gestão de Cartão.

- Novo teste e2e (e2e/testes/gestao-cartao.spec.ts) que filtra a Gestão de Cartão por ano, mês e pessoa e exporta o PDF gerado no navegador
- Verificado que o botão Exportar PDF fica desabilitado sem busca e habilitado após a busca retornar compras
- Validados o nome do arquivo baixado (gastos-cartao-AAAA-MM-….pdf), a assinatura %PDF- e o tamanho mínimo do arquivo, sem mensagem de erro na tela

### 1.1.1 — 30/11/2026

A tela Início fica com novo visual: a geração solar de hoje vira o destaque principal da página e a saudação passa a usar o primeiro nome de quem está logado.

- Novo cartão de destaque "Geração solar hoje" no Início, em âmbar (a cor de Casa), com o total do dia animado, a curva de potência, o pico, a leitura atual, a comparação com a média do mês e o botão "Ver Energia Solar"
- Cartão solar e Resumo do dia agora ficam lado a lado no topo, e o antigo cartão "Potência solar hoje" foi removido
- Indicador "Geração solar hoje" retirado da faixa de indicadores, que agora mostra 1 coluna no celular, 2 no tablet e 3 em telas grandes
- Saudação do Início com o primeiro nome do usuário logado (ex.: "Bom dia, Fulano")
- Nova animação de giro (casa-gira) no tema, usada no ícone de sol do cartão, e que respeita a preferência de movimento reduzido
- Largura máxima do conteúdo reduzida de 1600 para 1320 px

### 1.1.0 — 30/11/2026

Menu reorganizado por assunto, com cores próprias, busca rápida de telas (Ctrl K), menu lateral recolhível e nova tela "Mais" no celular. Os cartões ganharam animações e o PDF de gastos do cartão tem visual novo.

- Menu reorganizado em Finanças, Casa, Família e Administração, cada assunto com sua cor. Passagens passou para Família, Pessoas e Saúde do Servidor ficaram em Administração, e Administração começa fechada no menu lateral
- Nova busca rápida para ir direto a qualquer tela: abre com Ctrl K (⌘K no Mac) ou pela lupa, aceita busca sem acentos e permite escolher com as setas e Enter
- Menu lateral do computador agora pode ser recolhido para a barra de ícones. A escolha fica salva no navegador (localStorage casa.menuRecolhido)
- Barra de baixo do celular com 5 botões (Início, Finanças, Casa, Família e Mais). Cada botão volta para a última tela aberta no assunto, e no topo aparece um seletor com as telas daquele assunto
- Nova tela Mais (/mais) no celular: atalho para a busca, todas as telas, a área de Administração e a conta
- Cartões de indicadores com cor do tom, entrada em cascata e valores que contam a partir de zero na primeira vez que aparecem. Cabeçalho das telas mostra uma etiqueta colorida com o assunto. As animações são desligadas quando o sistema pede para reduzir movimento
- PDF de Gastos no cartão com novo visual: cabeçalho escuro, cartões coloridos, linhas da última parcela destacadas em âmbar e rodapé em todas as páginas
- Novos testes e2e do layout no celular e no computador. A verificação de saúde da API no script e2e/rodar.sh agora roda por um contêiner busybox

### 1.0.2 — 23/11/2026

A imagem Docker passa a ser gerada mais rápido e sem erro de permissão do nginx, usando a mesma base do Node dos testes.

- Imagem de build do Dockerfile trocada de node:26-alpine para node:26-slim, a mesma usada nos testes do commit e nos testes e2e. Assim fica só uma imagem do Node no disco.
- Cache do npm entre builds com BuildKit (RUN --mount=type=cache): sem mudança no package-lock, nenhum pacote é baixado de novo. O npm ci agora roda com --no-audit --no-fund. O build precisa do BuildKit ativo.
- Corrigida a permissão do nginx para gravar o pid: o arquivo /run/nginx.pid é criado e entregue ao usuário nextjs, em vez de só /var/run.
- Saída dos testes e2e (e2e/.saida, test-results e playwright-report) incluída no .dockerignore, para não entrar na imagem.

### 1.0.1 — 23/11/2026

Esta versão adiciona uma verificação automática que impede o front de citar ou usar serviços de IA, para que dados pessoais nunca sejam enviados a eles.

- Novo script scripts/sem-ia.mjs, que procura referências a serviços de IA (Anthropic, OpenAI, Gemini, Ollama, LangChain e outros) em src, public, index.html, nginx.conf, vite.config.ts, package.json e package-lock.json
- Novo comando npm run sem-ia, incluído no npm run check e por isso executado em todo commit
- A verificação falha e lista arquivo e linha de cada referência encontrada; também falha se src ou package.json não existirem, para não aprovar sem ter conferido nada
- Ignorados na verificação: node_modules, dist, .saida e arquivos de imagem e fonte

### 1.0.0 — 23/11/2026

O Crescimento ganha a aba Exames para guardar e ver resultados em PDF ou foto, e deixa de ter o resumo do mês e as perguntas feitas à IA.

- Nova aba Exames no Crescimento: envio de PDF, JPG ou PNG de até 25 MB, com nome sugerido a partir do arquivo, data (não pode ser futura) e observação, e lista agrupada por ano
- Visualizador de exame em tela cheia: imagem na tela, PDF embutido (no celular, botão Abrir PDF), além de Baixar, Editar e Excluir com confirmação; o arquivo vem com login e é exibido por um endereço blob: local, sem link público
- Endpoints usados pela tela: GET/POST /v1/crescimento/{id}/exames, PUT/DELETE /v1/crescimento/{id}/exames/{exameId} e GET /v1/crescimento/{id}/exames/{exameId}/arquivo; a API precisa estar numa versão que já tenha esses endpoints
- Removido o cartão Resumo do mês da tela Início, junto com as perguntas à IA (deixam de ser chamados /v1/crescimento/{id}/resumos e /resumos/.../perguntas)
- CSP do nginx.conf passa a aceitar blob: em img-src, frame-src e object-src (antes object-src 'none'); é preciso recarregar o nginx no servidor
- robots.txt passa a bloquear todo o site para buscadores (Disallow: /)
- Teste e2e do Crescimento passa a enviar, abrir e excluir um exame em PDF; o rodar.sh cria o arquivo de marcação da pasta de fotos e exames no container da API

### 0.3.0 — 22/11/2026

Esta versão traz a nova tela Passagens, que acompanha preços de voos, organiza a Saúde do Servidor em abas (com Internet e Ventilação novas), troca o visual para um tema escuro e deixa o sistema instalável como aplicativo (PWA).

- Nova tela Passagens (/passagens, só para admin, no grupo Viagens do menu): cadastro de rotas com datas fixas ou janela de datas, escalas, passageiros, preço-alvo no formato brasileiro (sem centavos) e queda percentual para alerta; também mostra o histórico de preços por trecho e os alertas, e permite pausar ou remover rotas (com opção de apagar o histórico). Consome GET /v1/passagens e POST/PUT/DELETE /v1/passagens/rotas.
- Saúde do Servidor dividida em abas (Visão geral, Internet, Discos, Ventilação, Containers, Sistema e Histórico), com a aba aberta guardada na URL (?aba=…).
- Nova aba Internet com ping por destino, DNS, IP público, interface de rede e testes de velocidade. Consome /v1/servidor/internet, /v1/servidor/internet/dia e /v1/servidor/internet/velocidade.
- Nova aba Ventilação com o estado das ventoinhas enviado pelo Home Assistant, quanto falta para ligar por sensor (SoC, HDs e NVMe), períodos em que ficaram ligadas e tempo ligado por dia. Consome /v1/servidor/ventilacao, /v1/servidor/ventilacao/dia e /v1/servidor/ventilacao/dias.
- Card "Internet e rede" da aba Sistema trocado pelo card "VPN (Tailscale)", que lista os aparelhos da tailnet e mostra quais estão acessando o servidor agora.
- Novo tema escuro "Grafite" em todas as telas, com títulos na fonte Baloo 2, Inter servida localmente (sem Google Fonts) e cores de gráficos revisadas para daltonismo.
- Sistema instalável como aplicativo (PWA): manifest, ícones, atalhos para Crianças e Álbum e service worker que guarda só a casca do app (a API não entra no cache). O nginx.conf foi ajustado para não manter sw.js e manifest em cache. Para funcionar, o servidor precisa da versão da casa-api que tem os endpoints novos e do nginx.conf atualizado.
- Novos testes de ponta a ponta com Playwright (login, Crescimento, Passagens e Ventilação, no celular e no computador), rodados por `npm run e2e` num ambiente Docker isolado. Eles precisam da imagem local casa-api e do CASA_API_DIR.

### 0.2.0 — 22/11/2026

Novo módulo Crescimento para acompanhar as crianças da família. Ele reúne num lugar só o álbum de fotos dos mêsversários, o diário, as curvas da OMS, os marcos do desenvolvimento e as vacinas.

- Nova tela Crescimento (/crescimento) na seção Família do menu. Permite criar a família, convidar membros com permissão (PUT/DELETE /v1/crescimento/familias/{id}/membros) e cadastrar crianças com sexo e dados do nascimento.
- Nova aba Início com as últimas medidas e seus percentis, a agenda de compromissos (GET /v1/crescimento/criancas/{id}/agenda) e sugestões de brincadeiras.
- Nova aba Diário com a linha do tempo paginada (GET …/linha-do-tempo), filtro por tipo e opção de mostrar só registros com fotos. Permite registrar medições, consultas com retorno e fotos (endpoints …/registros e …/fotos).
- Nova aba Curvas com os gráficos de peso, comprimento e perímetro cefálico sobre as curvas da OMS, com faixas P3 a P97 e tabela de percentis (GET …/curvas/{indicador}).
- Nova aba Álbum em carrossel, com momentos por mês e momentos especiais, foto de capa e peso do dia. O momento pode ser compartilhado ou baixado como cartão em JPEG (endpoints …/album e …/album/especiais).
- Novas abas Marcos e Vacinas para marcar os marcos atingidos, com data e anotação, e registrar as doses aplicadas e as vacinas extras, com lote e local (endpoints …/marcos e …/vacinas).
- Nginx ajustado para aceitar o envio de fotos de até 30 MB (client_max_body_size 30m e proxy_request_buffering off); a configuração precisa ser aplicada no servidor. Adicionadas as fontes Inter, Baloo 2 e Caveat e a opção confirmDisabled no ConfirmDialog.
