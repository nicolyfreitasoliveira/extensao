-- Cada perfil representa um usuário autenticado no Supabase Auth. O id reutiliza
-- auth.users.id para manter uma relação um-para-um e é removido junto com o usuário.
create table public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null check (length(trim(nome)) > 0),
  created_at timestamptz not null default now()
);

comment on table public.perfis is 'Dados complementares dos usuários autenticados.';
comment on column public.perfis.id is 'Mesmo identificador do usuário em auth.users.';

-- CPF é armazenado somente com 11 dígitos. A restrição UNIQUE impede que uma
-- mesma família seja cadastrada duas vezes e a validação evita valores incompletos.
create table public.familias (
  id bigint generated always as identity primary key,
  responsavel text not null check (length(trim(responsavel)) > 0),
  cpf varchar(11) not null unique check (cpf ~ '^[0-9]{11}$'),
  endereco text not null check (length(trim(endereco)) > 0),
  numero text not null check (length(trim(numero)) > 0),
  quantidade_dependentes integer not null default 0
    check (quantidade_dependentes >= 0),
  -- Mantém o usuário autenticado que realizou o cadastro, sem criar senhas
  -- próprias nem permitir que a autoria aponte para um usuário inexistente.
  criado_por uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default now()
);

comment on table public.familias is 'Famílias atendidas pelo projeto.';
comment on column public.familias.cpf is 'CPF sem pontuação, único por família.';
comment on column public.familias.quantidade_dependentes is 'Inicia em zero e não aceita valores negativos.';
comment on column public.familias.criado_por is 'Usuário do Supabase Auth que cadastrou a família.';

-- Uma doação só pode existir para uma família já cadastrada. RESTRICT preserva
-- o histórico e evita apagar uma família que possua doações registradas.
create table public.doacoes (
  id bigint generated always as identity primary key,
  familia_id bigint not null references public.familias (id) on delete restrict,
  tipo text not null default 'cesta_basica' check (length(trim(tipo)) > 0),
  quantidade integer not null default 1 check (quantidade > 0),
  observacao text,
  -- Registra a autoria da entrega com um usuário válido do Supabase Auth.
  criado_por uuid not null references auth.users (id) on delete restrict,
  entregue_em timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index doacoes_familia_id_idx on public.doacoes (familia_id);

comment on table public.doacoes is 'Registro de doações entregues às famílias.';
comment on column public.doacoes.familia_id is 'Família beneficiada; o vínculo é obrigatório.';
comment on column public.doacoes.tipo is 'Tipo da entrega; o padrão é cesta_basica.';
comment on column public.doacoes.quantidade is 'Quantidade de itens ou cestas entregues; deve ser positiva.';
comment on column public.doacoes.observacao is 'Observação opcional sobre a entrega.';
comment on column public.doacoes.criado_por is 'Usuário do Supabase Auth que registrou a entrega.';
