# AL Empreendimentos · Gestão de Obras (MVP)

Primeira versão navegável do sistema descrito no documento de escopo do projeto (guardado fora deste repositório): a **Fase 1 "Sexta-feira"** completa, uma prévia da Fase 2 (RDO) e a gestão de máquinas da Fase 3.

> **Versão de demonstração.** Os dados ficam salvos só no navegador de quem está usando (localStorage). Ainda não há login real nem banco compartilhado: a construtora num celular e o escritório em outro computador **não** veem os mesmos dados. Para mostrar o fluxo inteiro, troque de perfil no mesmo navegador.

## Como rodar

```powershell
npm install
```

```powershell
npm run dev
```

Abra http://localhost:5173. Para abrir no celular, na mesma rede Wi-Fi, use o endereço "Network" que o Vite mostra ao iniciar (rode `npm run dev -- --host`). Para gerar a versão de produção (instalável no celular), use `npm run build`; os arquivos vão para `dist/`.

## Versão publicada

Além do GitHub Pages, há uma versão privada publicada como artifact do Claude.

- Ela é gerada com `npm run build:artifact`, que cria `dist-artifact/` com caminhos relativos, navegação em memória e sem modo de app instalável. O ambiente do artifact não permite endereços próprios, service worker, impressão nem download.
- Nessa versão, "Imprimir / PDF" do RDO não aparece e a exportação para o contador copia o conteúdo em vez de baixar o arquivo.
- Cada pessoa que abre vê os próprios dados de exemplo, salvos no navegador dela.

## GitHub Pages

**Site publicado:** https://vitorguedesca-byte.github.io/al-gestao-obras/

A versão para o GitHub Pages sai com `npm run build:pages` e fica em `https://<usuário>.github.io/<repositório>/`.

- **Como publica:** o workflow `.github/workflows/pages.yml` gera e publica sozinho a cada push na branch `main`. No repositório, *Settings → Pages* precisa estar com a fonte em *GitHub Actions*.
- **Endereços:** a navegação vai depois do `#` (ex.: `…/al-gestao-obras/#/resumo`). Assim qualquer tela recarrega sem cair na página 404 do GitHub.
- **No celular:** dá para instalar como app pela opção "Adicionar à tela de início".
- **Dados:** continuam salvos só no navegador de cada pessoa, como na demonstração.
- **Para testar no Windows pelo Git Bash:** use `MSYS_NO_PATHCONV=1 BASE_PATH=/al-gestao-obras/ npm run build:pages`. Sem o `MSYS_NO_PATHCONV`, o Git Bash troca o caminho por uma pasta do Windows.

## O que tem

| Perfil | Telas |
|---|---|
| **Administrador** (Escritório AL) | Resumo (dashboard interativo: a pagar na sexta, indicadores, gastos por semana, produção, frota, construtoras, equipe e o que fazer hoje) · Construtoras (aprovar, pedir ajuste, recusar, registrar pagamento com comprovante e retenção) · Apontamento · RDO · Máquinas · Apuração semanal (diaristas a pagar, vales, horas dos CLT em CSV para o contador) · Equipe · Obras (cadastrar, editar, encerrar) · Usuários (convites e perfis) · Configurações |
| **Financeiro, Diretoria, Engenheiro** | As áreas marcadas para o perfil em *Usuários → Perfis*. Padrão: o financeiro aprova e paga; a diretoria acompanha o Resumo e aprova acima do limite; o engenheiro cuida de chamada, RDO e máquinas de todas as obras e valida os lançamentos |
| **Encarregado AL** | Chamada do dia pelo celular (presente, meia diária, falta, hora extra, copiar do dia anterior) · RDO no formato do modelo enviado pela AL, com impressão em PDF · Máquinas (leitura do horímetro, abrir chamado, registrar preventiva) |
| **Construtora** (encarregado ou responsável) | Minha semana (lançar gastos com foto do comprovante, fechar a semana no corte, corrigir o que a AL devolveu) · Histórico e pagamentos (saldo do contrato, comprovantes) |

**Máquinas e frota:**

- **Horímetro e odômetro:** a leitura final de cada máquina entra pelo RDO. Com horímetro, as horas do dia são calculadas pela diferença com a leitura anterior. Também dá para lançar leituras à mão.
- **Manutenção preventiva:** planos por horas, km ou dias, com barra de consumo e alerta quando falta 10% do intervalo. Ao registrar a manutenção feita, o contador recomeça. Máquina nova já recebe planos sugeridos pelo tipo; os intervalos são exemplos e devem seguir o manual do fabricante.
- **Manutenção corretiva:** chamado com foto; a máquina pode ficar marcada como parada, entra no RDO como "manutenção" e aparece no painel até ser concluída com solução e custo.
- **Documentos:** CRLV, seguro, contrato de locação, nota fiscal, manual, laudos, com vencimento e aviso 30 dias antes.
- **Locação:** locadora, valor, fim do contrato e aviso 10 dias antes.
- **Consumo de diesel:** média em litros por hora tirada dos RDOs, com destaque para dias mais de 25% fora da média. Mostra também horas no mês, custo de manutenção no ano e operadores autorizados.

**Usuários e acessos** (*Usuários*):

- **Convite por link:** o escritório informa nome, e-mail, perfil e onde a pessoa atua (obras da AL ou obras da construtora). O sistema gera um link pessoal, de uso único, que vence em 3, 7 ou 15 dias, com botões para copiar e mandar por WhatsApp ou e-mail. Quem recebe só confere o acesso, escolhe a senha e entra. Dá para cancelar ou gerar um link novo.
- **Perfis da AL:** administrador, administrativo e financeiro, diretoria, engenheiro de obra e encarregado. A tabela de *Perfis* define o que cada um abre e faz (inclusive quem aprova, quem aprova acima do limite e quem paga); o administrador sempre pode tudo. O encarregado só vê as obras dele.
- **Quem é de fora da AL:** encarregado da construtora (só as obras liberadas para ele) ou responsável da construtora (todas as obras dela com a AL, com seletor de obra no portal). Nunca veem equipe, máquinas, RDO, outras obras ou outras construtoras. Obra encerrada não recebe lançamento novo.
- **Desativar:** a pessoa sai na hora e não entra mais; o nome continua no histórico. Dá para reativar. Ninguém muda o próprio perfil e o último administrador não pode ser desativado.

**Cadastro de obras** (*Obras → Nova obra*, ou *Editar* em cada obra):

- **Dados da obra:** nome, tipo, local, início e quem executa (a AL ou uma construtora). Quem executa não muda depois de criada.
- **Obra da AL:** frentes de serviço, serviços previstos com unidade e quantidade (mais o que já foi feito antes do sistema) e o encarregado responsável. Dá para convidar um encarregado novo ali mesmo, com nome e e-mail. Serviço com produção lançada no RDO não pode ser removido.
- **Obra contratada:** construtora já cadastrada ou nova (nome, CNPJ, PIX), contrato por empreitada ou por administração, valor ou orçamento estimado, retenção técnica e quem da construtora tem acesso: o responsável vê a obra automaticamente, os encarregados já cadastrados são marcados e gente nova recebe convite.
- **Encerrar:** a obra sai da chamada, do RDO, do avanço no Resumo e dos cadastros de equipe e frota, mas o histórico fica. Antes de encerrar o sistema avisa quem da equipe, quais máquinas e quais lançamentos ainda estão ligados a ela. Dá para reabrir.
- **Convites criados no cadastro** aparecem logo depois de salvar, com o link para enviar, e ficam em *Usuários → Convites*.

**Regras que respondem às perguntas em aberto** ficam em *Configurações* e podem mudar sem mexer no código: início da semana, dia e hora do corte, dia do pagamento, valor acima do qual precisa da diretoria, horas da diária e acréscimo da hora extra do diarista. Os valores atuais (semana de sábado a sexta, corte quinta 18h, pagamento sexta) são suposições.

## Roteiro para mostrar à AL (10 minutos)

**Tela de entrada:** foto de escavadeira em obra, desfocada, com a logo. Dá para entrar pelos atalhos de demonstração ou digitando um destes e-mails, com qualquer senha (o login de verdade vem com o banco de dados):

| Perfil | E-mail |
|---|---|
| Escritório AL (administrador) | escritorio@al.demo |
| Camila Souza (financeiro) | camila@al.demo |
| Helena Duarte (diretoria) | helena@al.demo |
| Fernando Costa (engenheiro) | fernando@al.demo |
| Marcos Silva (encarregado AL) | marcos@al.demo |
| Ricardo Lima (encarregado, Construtora Horizonte) | ricardo@horizonte.demo |
| Paulo Mendes (responsável, Construtora Horizonte) | paulo@horizonte.demo |
| Juliana Prado (encarregada, Pedra Forte) | juliana@pedraforte.demo |

O exemplo também tem um encarregado desativado (José Ferreira), um convite esperando resposta (Carlos Nunes) e um que venceu (Sérgio Prado).

1. **Entre como Ricardo (Construtora Horizonte).** Mostre a semana, crie um lançamento com foto e feche a semana. Abra o cimento que a AL devolveu: tem o motivo, a conversa e o histórico.
2. **Entre como Escritório AL.** O Resumo mostra quanto pagar na sexta, os gráficos e o que fazer hoje; troque a obra e o período no topo e passe o mouse nos gráficos. Abra a Horizonte, aprove os lançamentos (o guindaste aparece com o aviso de diretoria) e registre o pagamento.
3. **Volte como Ricardo.** O pagamento aparece em *Histórico e pagamentos*.
4. **Entre como Marcos (encarregado AL).** Faça a chamada do dia com "Copiar do dia anterior", crie o RDO de hoje: o efetivo vem sozinho da chamada. Conclua e mostre o relatório no formato do exemplo.
5. **Volte como Escritório AL e abra Usuários.** Convide alguém da Pedra Forte, abra o link pelo botão de teste, crie a senha e veja que a pessoa entra direto no portal, só com a obra liberada. Em *Perfis*, mostre quem aprova e quem paga, e entre como Helena (diretoria) para ver o menu mais curto.
5. **Como Escritório AL, abra a Apuração semanal.** Diárias a pagar com vales descontados e, na aba CLT, a exportação para o contador.
6. **Abra Máquinas.** O caminhão RTA-3C52 está parado com chamado aberto; a escavadeira CAT 320 tem a troca de óleo vencida: clique em "Feita" e veja o contador recomeçar. O caminhão RTA-5D63 tem o seguro vencido e a pá carregadeira locada acaba o contrato em 5 dias.
7. Use **Configurações** para discutir as regras com a AL (corte, aprovação da diretoria, hora extra) e anote as respostas.

Para recomeçar a demonstração do zero: *Configurações → Restaurar dados de exemplo*.

## Estrutura

```
src/
  types.ts            modelo de dados
  store/seed.ts       dados fictícios, gerados em relação à data de hoje
  store/store.ts      estado e ações (zustand + localStorage)
  lib/calculos.ts     regras: semana aberta, totais, apuração, desempenho do RDO
  lib/datas.ts        semana de fechamento, corte, dia de pagamento
  components/         layout, componentes de interface, lançamentos, contrato
  pages/              uma tela por arquivo
public/               logo e ícones gerados a partir da logo original da AL
```

Stack: React 19 + TypeScript + Vite + Tailwind 4, instalável no celular (PWA).

## Visual

Estilo Apple: Human Interface Guidelines mais a skill [apple-design](https://github.com/emilkowalski/skills/blob/main/skills/apple-design/SKILL.md).

- **Base:** estrutura e movimento no estilo Apple, mas só nos tons da logo: grafite #2E2E2E e dourado #F8B000, sobre fundo #F5F5F7 com superfícies brancas. Vermelho só para o que é crítico (vencido, parado, recusado). A fonte é a do sistema, com Inter como alternativa onde a SF não existe.
- **Navegação:** barra lateral e barra de abas flutuantes de vidro.
- **Folhas:** sobem de baixo no celular e fecham arrastando para baixo, com resistência elástica e velocidade.
- **Toque e movimento:** resposta ao pressionar (escala 0,97). Respeita "reduzir movimento", "reduzir transparência" e "aumentar contraste" do sistema.
- **Onde ajustar:** cores e tokens em `src/index.css`, componentes em `src/components/ui.tsx`.
- **Fundo da tela de entrada:** `public/fundo-obra.jpg`, foto gerada por IA (escavadeira de perto, terra caindo, luz de fim de tarde), 1024 × 1024. Para usar uma foto de obra da própria AL, basta substituir o arquivo com o mesmo nome; o desfoque e o escurecimento vêm da classe `.cena-obra` em `src/index.css`.
- **Gráficos** (`src/components/graficos.tsx`):
  - seguem a skill de visualização de dados no padrão "destaque": dourado no item principal, grafite e cinza no resto (o validador da skill confirma que as três se distinguem, inclusive para daltonismo);
  - colunas de até 24px, 2px de espaço entre partes e linhas de 2px;
  - dica com todas as séries, legenda clicável e "Ver tabela" em cada gráfico.

## Próximos passos

1. **Banco e login reais** (ex.: Supabase): cada pessoa com sua senha e a construtora vendo só o próprio contrato, garantido no banco. O convite vira um e-mail de verdade e o link passa a abrir em qualquer aparelho; perfis e permissões viram regras no banco (hoje quem barra é a própria tela, no navegador). A troca é concentrada em `store/store.ts`; as telas não mudam.
2. **Publicar** (ex.: Vercel; o `vercel.json` já está pronto) para a AL testar pelo celular.
3. Recibo semanal do diarista com assinatura no celular, notificações, alerta de diarista habitual.
4. Máquinas: checklist diário pré-uso feito pelo operador e custo por obra (horas × custo-hora + locação + manutenção).
5. Fase 4 (planejamento e segurança), conforme o escopo.
