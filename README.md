<h1 align="center">
  <img src="docs/visual/capa.webp" width="100%" alt="Lembraí — Você manda no WhatsApp. A Lembraí organiza." />
</h1>

<p align="center">
  <a href="https://lembrai-chat.vercel.app/"><strong>Abrir o Lembraí</strong></a>
  &nbsp;·&nbsp; <a href="#demonstração">Demonstração</a>
  &nbsp;·&nbsp; <a href="#execução-local">Execução local</a>
  &nbsp;·&nbsp; <a href="#arquitetura">Arquitetura</a>
  &nbsp;·&nbsp; <a href="#documentação">Documentação</a>
</p>

A **Lembraí** é uma assistente acadêmica que transforma mensagens do WhatsApp em tarefas, provas e lembretes. Você registra o prazo na conversa e acompanha as entregas, os estudos e o progresso da semana no painel web.

## Demonstração

> Tenho prova de Cálculo sexta às 19h.

Na segunda-feira, 15 de março, a estudante envia essa mensagem. A Lembraí identifica a matéria, calcula a data da próxima sexta e registra a prova para **19 de março, às 19h**. O mesmo compromisso aparece em **Hoje** e no **Calendário**.

![Demonstração ilustrada: a prova enviada pelo WhatsApp aparece como próximo prazo no painel e no dia 19 no calendário de março de 2027.](docs/visual/demonstracao.gif)

<p align="center">
  <sub>Simulação com dados fictícios. Veja cada etapa em alta resolução:</sub><br />
  <a href="docs/visual/conversa.webp">01 · Conversa</a>
  &nbsp;→&nbsp; <a href="docs/visual/painel.webp">02 · Painel</a>
  &nbsp;→&nbsp; <a href="docs/visual/calendario.webp">03 · Calendário</a>
</p>

### O que você pode pedir

| No WhatsApp | O que a Lembraí faz |
| :--- | :--- |
| “O que tenho hoje?” | Lista os compromissos do dia. |
| “Quais são minhas pendências?” | Mostra as atividades que ainda estão em aberto. |
| “Quero estudar normalização até 22/03/2027 às 18h.” | Registra o assunto e o prazo de estudo. |
| “Marque o trabalho de redes como concluído.” | Localiza o trabalho e atualiza o status. |

No painel, **Planos de estudo** permite escolher um assunto, definir a duração das sessões e acompanhar as que já foram concluídas.

## Simulação de posts para Instagram

Três peças conceituais em formato 4:5. Abra cada imagem para ver a arte em **1080 × 1350 px**.

<p align="center">
  <a href="docs/visual/01-era-pra-hoje.webp"><img width="32%" src="docs/visual/01-era-pra-hoje.webp" alt="Era pra hoje? Mande o prazo no WhatsApp. Despertador rosa sobre um caderno." /></a>
  <a href="docs/visual/02-da-conversa-pra-agenda.webp"><img width="32%" src="docs/visual/02-da-conversa-pra-agenda.webp" alt="Da conversa pra agenda. Exemplo de mensagem: Prova de cálculo sexta às 19h." /></a>
  <a href="docs/visual/03-pendencias.webp"><img width="32%" src="docs/visual/03-pendencias.webp" alt="O que falta pra semana? Estudante consultando as pendências no celular." /></a>
</p>

## Arquitetura

| Componente | Responsabilidade |
| :--- | :--- |
| [Frontend](frontend) · React e Vite | Exibe o painel, as tarefas, os planos de estudo e o calendário. |
| [API](backend/src) · Node.js e Express | Valida a sessão, recebe os eventos do WhatsApp e aplica as regras de negócio. |
| [Chatbot](chatbot/aplicativo) · Python e FastAPI | Identifica a intenção da mensagem e extrai informações como matéria, data e horário. |
| [Evolution API](backend/src/integracoes/evolution-api) | Conecta o WhatsApp ao backend pelo webhook `POST /api/webhooks/evolution` e envia respostas. |
| [Supabase](docs/autenticacao-supabase.md) | Gerencia a autenticação e os dados persistentes da aplicação em PostgreSQL. |
| [Filas](backend/src/filas) · BullMQ e Redis/Valkey | Distribuem o processamento de mensagens e lembretes entre os workers. |

Em produção, execute a **API**, o [worker](backend/src/worker.js) e o [agendador](backend/src/agendador-worker.js) em processos separados. O PostgreSQL da Evolution API é independente do banco da Lembraí no Supabase.

## Documentação

- [Arquitetura do MVP](docs/arquitetura-mvp.md) · fluxo de mensagens e decisões técnicas
- [Guia de execução](LEIA-ME.md) · integrações e comandos por serviço
- [Operação em produção](docs/operacao-producao.md) · implantação, monitoramento e recuperação
- [Design system](docs/design-system-lembr-ai.md) · cores, tipografia e componentes

---

Desenvolvido por [Cristian Lira](https://github.com/CristianLira-dev) · [Licença MIT](LICENSE)
