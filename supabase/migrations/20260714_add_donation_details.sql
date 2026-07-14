-- Execute esta migração em bancos que já possuíam a tabela doacoes.
-- O tipo recebe cesta_basica nos registros existentes. A autoria fica anulável
-- para preservar o histórico anterior, mas a policy exige autoria nos novos dados.
alter table public.doacoes
  add column if not exists tipo text not null default 'cesta_basica'
    check (length(trim(tipo)) > 0),
  add column if not exists observacao text,
  add column if not exists criado_por uuid references auth.users (id) on delete restrict;

comment on column public.doacoes.tipo is 'Tipo da entrega; o padrão é cesta_basica.';
comment on column public.doacoes.observacao is 'Observação opcional sobre a entrega.';
comment on column public.doacoes.criado_por is 'Usuário do Supabase Auth que registrou a entrega.';

-- A policy é recriada para impedir que um usuário registre entrega em nome alheio.
drop policy if exists "Usuário autenticado registra doações" on public.doacoes;

create policy "Usuário autenticado registra doações"
on public.doacoes
for insert
to authenticated
with check (criado_por = auth.uid());
