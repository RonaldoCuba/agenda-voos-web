<<<<<<< HEAD
# Agenda de Voos — somente Web

Código-fonte do frontend Web em React 19, TypeScript, TanStack Start/Router, Vite e Tailwind CSS 4.
Este pacote abre diretamente o login da Web, sem painel de apresentação, moldura de navegador,
telas do App, fluxo ilustrado ou galeria de componentes.

## Executar localmente

Instale Node.js 24 LTS e Bun. Extraia o ZIP e abra o terminal na pasta `agenda-voos-web`:

```sh
bun install --frozen-lockfile
bun run dev --host 127.0.0.1 --port 5173
```

Abra http://localhost:5173/. O início redireciona para `/web?tela=login`.
Clique em **Entrar** para explorar a agenda. Não é necessário `.env`. O comando usa o modo `standalone` do Vite, sem a inspeção visual do editor.
O seletor **Perfil de demonstração** permite explorar Coordenação e Piloto Chefe;
não concede permissões reais e não substitui autenticação.
O botão **Sair** volta ao login demonstrativo. Ctrl+C encerra o servidor.

## Navegação Web

- Login → Agenda → Novo voo → Publicar/Salvar rascunho → Detalhe lateral.
- Agenda → selecionar voo → consultar dados, histórico e bloqueio operacional.
- Coordenação → detalhe → alterar horário ou cancelar.
- Piloto Chefe → detalhe → designar tripulação e notificar (demonstração).
- Menu lateral → Voos, Passageiros, Relatórios, Briefings e Administração.
- Agenda alterna Semana/Mês; perfil é escolhido no login ou no cabeçalho.

A Web é focada em desktop a partir de 1280 px. Em telas menores haverá rolagem horizontal,
sem reduzir artificialmente toda a aplicação. O conteúdo ocupa a altura da janela.
Não inclui aplicação nativa nem rota `/app`.

## Arquivos para começar

| Arquivo | Responsabilidade |
| --- | --- |
| `src/routes/index.tsx` | Entrada e redirecionamento para login |
| `src/routes/web.tsx` | Navegação Web por parâmetros tela, perfil e voo |
| `src/components/proto/web-shell.tsx` | Cabeçalho, menu, agenda e detalhe lateral |
| `src/components/proto/web-screens.tsx` | Login, cadastro, lista, relatórios, briefings e administração |
| `src/components/proto/primitives.tsx` | Elementos visuais, sem molduras ou painel |
| `src/components/ui/` | Componentes reutilizáveis |
| `src/styles.css` | Paleta e estilos |
| `src/lib/flights.ts` | Exemplos e regras de apresentação |
| `src/hooks/use-flights.tsx` | Estado demonstrativo em memória |
| `src/lib/flight-operations.ts` | Contratos de entrada para futura integração |
| `src/test/` | Testes de regras e contratos |

O nome `proto` das pastas foi preservado para facilitar a comparação com o projeto original;
isso não acrescenta um painel de esboço à aplicação. `src/routeTree.gen.ts` é gerado pelo Vite.

## Limites atuais

Este é um ponto de partida para desenvolver a Web, não um sistema operacional completo.
Os voos e usuários exibidos são exemplos. Alterações ficam em memória: recarregar restaura os exemplos.
Login e SSO não verificam credenciais. Uploads, exportações, criação de briefings e gestão
persistente de usuários precisam de integração. Passageiros ainda não tem cadastro completo;
a tabela de passageiros por voo está em Relatórios. A busca global é visual.

Nenhuma credencial, conta real, banco, migração, função operacional de servidor ou cliente de
acesso ao Cloud acompanha o pacote. Os contratos de entrada foram mantidos como referência.
Para uso real, conecte as telas ao **mesmo backend Lovable Cloud existente**; não crie outra
base operacional para a Web. Permissões, histórico e ACK dos dois pilotos para a versão
atual devem continuar sendo verificados no servidor. Não use esta demonstração com dados reais.

A instalação precisa de internet. As fontes IBM Plex usam Google Fonts, com alternativas locais.
Dependências e configuração de compilação do projeto original foram preservadas; algumas
bibliotecas ainda não utilizadas podem ser removidas depois com o gerenciador de pacotes.

## Testes e compilação

```sh
bun run test --maxWorkers=2
bun run build
```

TanStack Start usa um servidor: não abra os arquivos com duplo clique como HTML estático.
O pacote mantém a configuração pública `@lovable.dev/vite-tanstack-config` e o adaptador
original. O código herdado possui pendências de formatação; não execute formatação global
sem revisar as alterações. Consulte `VERIFICACAO.md` para os testes desta entrega.
=======
# agenda-voos-web
Web Application voltada para agenda de voos particulares
>>>>>>> e50d68fa6079791e2214874cd0dde01d1e6fb177
