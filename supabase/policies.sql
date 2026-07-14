-- RLS começa negando todo acesso para papéis que não possuam uma policy.
-- Assim, visitantes (papel anon) não conseguem ler nem alterar dados.
alter table public.perfis enable row level security;
alter table public.familias enable row level security;
alter table public.doacoes enable row level security;

-- Permite que cada usuário autenticado veja somente a linha cujo id corresponde
-- ao seu próprio usuário do Supabase Auth. Não há policy para alterar perfis.
create policy "Usuário consulta o próprio perfil"
on public.perfis
for select
to authenticated
using (id = auth.uid());

-- Usuários autenticados podem consultar as famílias cadastradas. A ausência de
-- policy para anon mantém visitantes sem qualquer acesso à tabela.
create policy "Usuário autenticado consulta famílias"
on public.familias
for select
to authenticated
using (true);

-- Usuários autenticados podem cadastrar famílias, desde que gravem o próprio
-- id em criado_por. WITH CHECK impede atribuir o cadastro a outro usuário.
create policy "Usuário autenticado cadastra famílias"
on public.familias
for insert
to authenticated
with check (criado_por = auth.uid());

-- Usuários autenticados podem consultar o histórico de doações, enquanto
-- visitantes continuam bloqueados por não receberem esta policy.
create policy "Usuário autenticado consulta doações"
on public.doacoes
for select
to authenticated
using (true);

-- Usuários autenticados podem registrar doações apenas em seu próprio nome.
-- As restrições de família existente e de quantidade positiva continuam no schema.
create policy "Usuário autenticado registra doações"
on public.doacoes
for insert
to authenticated
with check (criado_por = auth.uid());
