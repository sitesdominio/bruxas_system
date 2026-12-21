# Olho da Bruxa — Registro de alterações de funcionalidades

Resumo curto das mudanças que afetam o que o sistema faz. Mais recentes primeiro.
Legenda: ✅ funciona e foi testado · ⚠️ depende de configuração/migration · 🧪 demonstrativo.

## 2026-12-21 — Autenticação e gerenciamento de conta
- ✅ **Login** (modal): formulário com Enter, validação de e-mail/senha, botão mostrar/ocultar senha, estado "Entrando…", erro genérico ("E-mail ou senha incorretos.") igual para senha errada e e-mail inexistente.
- ✅ **Cadastro**: nome, e-mail, senha e confirmação; a mesma mensagem neutra para conta nova e e-mail já cadastrado (sem expor contas). Funciona com confirmação de e-mail ligada (o projeto está assim) e desligada.
- ✅ **Recuperação de senha**: resposta neutra, intervalo de 60 s entre envios, aviso de limite de envios do Supabase. O link inválido/expirado/já usado reabre "Esqueci minha senha" com explicação.
- ✅ **/redefinir-senha**: confere a sessão de recuperação, valida e confirma a nova senha, trata senha igual à atual/senha fraca/sessão expirada, encerra as outras sessões e mantém o usuário conectado.
- ✅ **Sessão e perfil**: a interface acompanha login/logout/expiração; "Minha conta" abre o perfil real (nome, e-mail, papel) com botão **Sair**; equipe e administração veem o atalho para a gestão. O "Olá, Marina" fixo foi removido.
- ✅ **/gestao protegida no servidor**: anônimo vai ao login (e volta à gestão depois de entrar); cliente sem papel é barrado; falha ao consultar papéis nega o acesso. Cabeçalho com nome e papel reais. Hierarquia preservada: cliente < equipe < administração (`user_roles`).
- ✅ **Callback de e-mail**: distingue link expirado de inválido e avisa "e-mail confirmado".
- ✅ **Testes**: `pnpm test` (37, funções puras), `pnpm test:ui` (51, Vitest: modais, perfil, redefinição, callback, guarda de /gestao, reservas), banco no PGlite (54/54 e 20/20) e 25 verificações no Supabase real com contas fictícias (apagadas ao final) + 8 no app rodando contra o Supabase real (guarda de /gestao com cookies de sessão reais).
- ⚠️ Nenhuma migration nova foi necessária. O efeito da `20261109` **já estava aplicado** no banco (fora do histórico de migrations do Supabase, que só lista a baseline e a de produtos); o registro anterior "não aplicada" estava desatualizado.
- ⚠️ **Não validado**: e-mails reais de confirmação/recuperação (sem caixa de teste), Site URL / Redirect URLs / templates de e-mail e política de senha do painel (o acesso por MCP não os expõe; ver `supabase/README.md`), deploy e variáveis na Vercel.
- ⚠️ Alerta pendente (fora do escopo desta entrega): o Next.js 16.4.0 tem avisos de segurança publicados; a correção está na 16.4.6. Proteção contra senhas vazadas do Supabase está desligada (exige plano Pro).
- Limites atuais: "Minhas compras", "Meus agendamentos" e "Dados pessoais" no perfil ainda não fazem nada; os dados da agenda/pedidos em `/gestao` seguem 🧪 demonstrativos; a reserva usa telefone "A confirmar".

## 2026-11-10 — Controle de produtos
- ✅ **Gestão de produtos** em `/gestao`: adicionar, editar, excluir, ver valor, estoque e vendas.
- ✅ **Botão "No site"** liga/desliga a exibição. Só liga se estoque > 0 (regra na tela **e** no banco).
- ✅ **Esgotou, sai do site**: ao vender o último item o produto é despublicado automaticamente.
- ✅ **Registrar venda** (−1 estoque, +1 venda) de forma atômica; não deixa vender acima do estoque.
- ✅ **Vitrine** (`/` e `/banhos`) lê só produtos publicados e com estoque. Sem estoque/vendas expostos ao público.
- ✅ Migration `20261110000000_products_inventory.sql` **aplicada** no Supabase `supabase-gray-dog` e validada no banco real (8/8 verificações em transação revertida: regras de estoque, venda, RLS de equipe/cliente/anônimo). Se o banco não responder, a vitrine cai nos 3 produtos de demonstração 🧪.
- ⚠️ Aviso do Advisor do Supabase (ERROR `security_definer_view`) em `products_public`: é intencional, a view filtra linhas/colunas para o público sem expor estoque e vendas.
- ⚠️ Gestão exige conta com papel em `user_roles` (a primeira conta de equipe é criada manualmente no Supabase).
- Limites atuais: "vendas" são registradas manualmente (o checkout/Mercado Pago ainda não existe); o carrinho não confere estoque; os demais cards de `/gestao` (agenda, pedidos, receita) continuam 🧪 demonstrativos.
- Testes: banco 20/20 (PGlite) + 8/8 no Supabase real, validação 6/6, tela com Supabase simulado 17/17. Falta testar a tela logada no Supabase real (nenhuma conta de equipe ainda).

## 2026-11-10 — Site e carrinho
- ✅ Busca de produtos no header; página `/banhos` só com produtos; produtos já na primeira tela.
- ✅ Carrinho redesenhado (painel acima do header). ⚠️ "Finalizar compra" só abre o login (🧪 sem pagamento).
- Cruz do hero com efeito 3D ligado à rolagem.

## 2026-11-09 — Fundação de usuários e segurança
- ✅ Sessão persistente (`proxy.ts` + cookies) e callback de login seguro (valida `next`).
- ⚠️ Migration `20261109…`: papéis em `user_roles`, RLS e grants de `profiles`/`reservations`. Não aplicada.
- ⚠️ Cadastro/login na tela: ainda sem a correção de feedback e validação; precisa das variáveis `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` no ambiente.

## 2026-11-07 — Base V0/Next.js
- Base oficial do projeto passou a ser a versão V0 (Next.js 16 + Supabase), branch `v0/reservas-supabase`.
