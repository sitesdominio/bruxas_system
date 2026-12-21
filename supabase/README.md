# Supabase — migrations e guia de configuração

> Nenhuma migration deste diretório é aplicada automaticamente. Aplique sempre
> primeiro em um projeto de **desenvolvimento** e só depois no definitivo.

## Migrations

| Arquivo | O que faz |
|---|---|
| `20261107000000_baseline_v0_schema.sql` | Documenta o schema criado pelo V0 (`profiles`, `services`, `reservations`, trigger). Idempotente. **Sem** políticas, grants ou dados de exemplo. |
| `20261109000000_auth_foundation_security.sql` | Cria `user_roles`, `is_staff()`/`is_admin()`, substitui TODAS as políticas e grants de `profiles`, `services` e `reservations`, reforça o trigger de perfil, cria perfis faltantes e limites de tamanho. Não apaga tabelas, colunas nem dados. |

**Ordem de aplicação**

- Projeto `hyxz…` (já tem o schema do V0): basta a migration `20261109…`. A baseline é inofensiva se também for executada.
- Projeto novo (Preview/Desenvolvimento): baseline e depois `20261109…`.

## Antes de aplicar (consultas somente leitura, no SQL Editor)

```sql
-- 1) Quem tem papel elevado hoje? Revise: se alguém não deveria ter, o papel foi autoconcedido (falha P1).
select p.id, u.email, p.role from public.profiles p join auth.users u on u.id = p.id where p.role <> 'customer';

-- 2) Contas sem perfil (a migration cria os perfis que faltam).
select count(*) from auth.users u left join public.profiles p on p.id = u.id where p.id is null;

-- 3) Há reservas com status alterado indevidamente?
select status, count(*) from public.reservations group by status;
```

A migration **não** copia `profiles.role` para `user_roles` de propósito: se a falha
P1 tiver sido explorada, a cópia automática legitimaria um papel indevido. A
partir da migration, `profiles.role` deixa de conceder qualquer acesso.

## Conceder o primeiro administrador (manual, no SQL Editor)

```sql
-- Troque pelo UUID da conta (Authentication > Users). Papéis: 'staff' ou 'admin'.
insert into public.user_roles (user_id, role) values ('<UUID-DA-CONTA>', 'admin');
```

## Configuração manual no painel do Supabase (Authentication)

1. **URL Configuration → Site URL**: a URL de produção definitiva.
2. **Redirect URLs**: `https://<dominio-final>/**`, `http://localhost:3000/**` e o curinga dos previews da Vercel, no formato `https://*-<slug-da-conta-vercel>.vercel.app/**`.
3. **Providers → Email**: manter a confirmação de e-mail ligada; definir tamanho mínimo de senha.
4. **SMTP**: configurar um provedor próprio antes de enviar e-mails a clientes reais (o SMTP padrão tem limite baixo).
5. **Email Templates** (opcional, recomendado): usar o formato `token_hash`, que não depende de abrir o e-mail no mesmo navegador:
   - Confirmação: `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=signup`
   - Recuperação: `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery&next=/redefinir-senha`
6. Confirmar, em **Table Editor / Database → Tables**, que `profiles`, `services`, `reservations` e `user_roles` estão com RLS ativo.

## Variáveis de ambiente (nomes; os valores ficam só no painel da Vercel / `.env.local`)

| Variável | Onde | Observação |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Production, Preview, Development | Um projeto Supabase por ambiente (Preview/Dev separados do definitivo) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Production, Preview, Development | Chave publicável; pode ir ao navegador |
| `NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL` | **Somente Development** | Não definir em Preview/Production |
| `SUPABASE_SERVICE_ROLE_KEY` | **Não usar nesta etapa** | Nunca com prefixo `NEXT_PUBLIC_`; só em código de servidor, se um dia for necessário |

## Autenticação: estado verificado e ajustes necessários (2026-12-21)

**Verificado no projeto `supabase-gray-dog`** (somente leitura + contas fictícias, depois removidas):
- RLS ativo em `profiles`, `services`, `reservations`, `user_roles` e `products`; políticas iguais às das migrations.
- O efeito da `20261109` está aplicado, mas o histórico de migrations do Supabase lista só `create_reservations_and_profiles` e `products_inventory`. Se for preciso registrar, faça-o com uma migration nova e idempotente (não reaplique a `20261109` às cegas).
- Confirmação de e-mail está **ligada** (cadastro repetido devolve usuário sem identidades e sem sessão).
- Os códigos de erro reais (`invalid_credentials`, `same_password`, `weak_password`) correspondem aos tratados em `lib/auth/messages.ts`.

**Precisa ser feito/conferido no painel (Authentication)** — não foi possível ler nem alterar por MCP:
1. **URL Configuration**: Site URL do domínio definitivo; Redirect URLs com `https://<dominio>/**`, `http://localhost:3000/**` e o curinga dos previews da Vercel (`https://*-<slug-da-conta>.vercel.app/**`). Sem isso o link do e-mail cai no Site URL.
2. **Email Templates** (confirmação e recuperação) no formato `token_hash`, em português, para o link funcionar mesmo aberto em outro navegador:
   - Confirmação: `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=signup`
   - Recuperação: `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery&next=/redefinir-senha`
   Com o modelo padrão (`{{ .ConfirmationURL }}`, fluxo PKCE) o link só funciona no mesmo navegador que pediu o e-mail.
3. **Senhas**: tamanho mínimo 8 (o app valida de 8 a 72). Proteção contra senhas vazadas exige plano Pro (não ativada, para não gerar custo).
4. **SMTP próprio** antes de enviar a clientes reais (o padrão tem limite baixo de e-mails por hora).

**Contas de teste**: nunca use as contas reais. Para validar com o banco real, crie contas fictícias (domínio `@invalid.test`), dê papel apenas à conta de equipe com `insert into public.user_roles ...` e apague tudo ao final (`delete from public.user_roles ...; delete from auth.users where email like '%@invalid.test';`).

## Testes de RLS (local, sem conectar ao Supabase)

`node supabase/tests/rls-pglite.mjs` executa as migrations em um Postgres local
(PGlite) com os papéis do Supabase emulados e verifica o isolamento entre
usuários. Requer `@electric-sql/pglite` (já está nas devDependencies). É uma emulação: repita a validação em um projeto Supabase real.
