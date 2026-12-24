# Verificação — pacote somente Web — 24/12/2026

Verificado em Linux, Node.js 24.24.0 e Bun 1.4.5, sem `.env` ou credenciais.

- Instalação com `bun install --frozen-lockfile`: aprovada.
- Compilação final com `bun run build`: aprovada.
- Testes de regras e contratos: 10 aprovados em 2 arquivos.
- Chromium 1280 × 1800: início redireciona para login da Web.
- Login demonstrativo → agenda; alternância Semana/Mês exercitada.
- Novo voo → salvar rascunho → detalhe lateral: exercitado.
- Detalhe V-0143 com bloqueio pré-voo e alternância Piloto Chefe: exercitados.
- Menus Voos, Relatórios, Briefings, Administração e Passageiros: abertos.
- Sair → login demonstrativo: exercitado.
- Capturas de login, agenda e detalhe conferidas visualmente.
- Nenhum erro de página ou console registrado na conferência final.
- Apenas rotas `/` e `/web`; sem painel, molduras ou fontes do App.

Não verificado: Windows/macOS, autenticação real, SSO, upload, exportações,
persistência, chamadas ao Cloud e publicação. Esses recursos não foram conectados.
A busca global é visual e Passageiros ainda não tem cadastro completo.
Pendências de formatação herdadas não foram alteradas.
