# Sistema Amigos do Bem

## Banco de dados (Supabase)

O esquema inicial está em [supabase/schema.sql](supabase/schema.sql). Ele cria as
tabelas `perfis`, `familias` e `doacoes` com as regras básicas de integridade.

### Executar o esquema e as políticas

1. Crie ou abra um projeto no [Supabase](https://supabase.com).
2. No painel do projeto, abra **SQL Editor**.
3. Crie uma nova consulta, copie todo o conteúdo de `supabase/schema.sql` e clique
   em **Run**.
4. Depois de executar o esquema, crie outra consulta, copie todo o conteúdo de
   [supabase/policies.sql](supabase/policies.sql) e clique em **Run**. As
   políticas dependem das tabelas já existirem.
5. Confirme em **Table Editor** que as tabelas `perfis`, `familias` e `doacoes`
   foram criadas e que o RLS está habilitado em cada uma.

As políticas permitem acesso somente a usuários autenticados: eles podem consultar
famílias e doações, cadastrar famílias e registrar doações. Um perfil só pode ser
consultado pelo respectivo usuário. Visitantes não autenticados não têm acesso.

No navegador, use apenas a chave pública (anon) do Supabase junto da sessão do
usuário autenticado. Nunca exponha nem use a chave `service_role` no navegador,
pois ela ignora as políticas de RLS.

### Configurar o cliente JavaScript

1. Copie `js/supabaseConfig.example.js` para `js/supabaseConfig.js`.
2. No painel do Supabase, abra **Connect** e copie a **Project URL** para `url`.
3. Copie a chave **Publishable** (ou a chave pública **anon**, se o projeto usar
   as chaves legadas) para `anonKey`.
4. Não use `service_role`, `secret key` ou qualquer chave privada nesse arquivo.

O arquivo `js/supabaseConfig.js` está no `.gitignore` e não deve ser enviado ao
Git. O projeto carrega o cliente oficial `supabase-js` via CDN e mostra uma
mensagem visível caso a configuração ou a conexão falhe.

### Criar o primeiro usuário de teste

1. No painel do Supabase, abra **Authentication** > **Users**.
2. Clique em **Add user** e selecione **Send invitation**.
3. Informe um e-mail que você possa acessar e conclua o convite recebido para
   definir a senha.
4. Entre na página inicial do projeto usando esse e-mail e a senha escolhida.

O login usa o Supabase Auth com e-mail e senha. A senha é enviada somente no
momento da autenticação e não é armazenada pelo projeto no `localStorage`; não
existe nem deve ser criada uma tabela própria de senhas.

O formulário de cadastro já está conectado ao Supabase. A busca de famílias e o
registro de entregas também usam a sessão autenticada e não recarregam a página.

### Atualizar uma base já criada

Se você executou uma versão anterior de `schema.sql` antes da adição do cadastro
de famílias, execute também [supabase/migrations/20260714_add_criado_por_to_familias.sql](supabase/migrations/20260714_add_criado_por_to_familias.sql)
no **SQL Editor**. Ela adiciona a autoria dos novos cadastros e atualiza a policy
de inserção sem alterar as famílias existentes.

Se a tabela `doacoes` já existia antes do registro de entregas, execute também
[supabase/migrations/20260714_add_donation_details.sql](supabase/migrations/20260714_add_donation_details.sql).
Ela adiciona tipo, observação e autoria às entregas, além de atualizar a policy.

### Teste manual das regras

Após executar o esquema, no **SQL Editor** execute os comandos abaixo. O primeiro
cadastra uma família válida; os dois seguintes devem apresentar erro por CPF
duplicado e por quantidade negativa de dependentes.

```sql
insert into public.familias
  (responsavel, cpf, endereco, numero, quantidade_dependentes)
values
  ('Maria da Silva', '12345678901', 'Rua das Flores', '100', 2);

insert into public.familias
  (responsavel, cpf, endereco, numero)
values
  ('Outra Pessoa', '12345678901', 'Rua B', '20');

insert into public.familias
  (responsavel, cpf, endereco, numero, quantidade_dependentes)
values
  ('Pessoa Inválida', '98765432100', 'Rua C', '30', -1);
```

Para registrar uma doação válida para a família inserida no exemplo:

```sql
insert into public.doacoes (familia_id)
values ((select id from public.familias where cpf = '12345678901'));
```

Uma tentativa de inserir uma doação com um `familia_id` inexistente também deve
apresentar erro, comprovando a chave estrangeira:

```sql
insert into public.doacoes (familia_id)
values (999999);
```
