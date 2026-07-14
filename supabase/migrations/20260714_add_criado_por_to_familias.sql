-- Execute esta migração somente em projetos que já executaram uma versão
-- anterior de schema.sql, que ainda não possuía a coluna criado_por.
-- A coluna permanece anulável para não invalidar famílias históricas, cuja
-- autoria não pode ser deduzida com segurança. Novos cadastros são protegidos
-- pela policy abaixo e sempre precisam informar o usuário autenticado.
alter table public.familias
  add column if not exists criado_por uuid references auth.users (id) on delete restrict;

comment on column public.familias.criado_por is 'Usuário do Supabase Auth que cadastrou a família.';

-- A policy antiga permitia qualquer valor. Ela é recriada para impedir que um
-- usuário autenticado registre uma família em nome de outro usuário.
drop policy if exists "Usuário autenticado cadastra famílias" on public.familias;

create policy "Usuário autenticado cadastra famílias"
on public.familias
for insert
to authenticated
with check (criado_por = auth.uid());
