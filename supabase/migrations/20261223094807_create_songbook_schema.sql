create table public.canti_solo_testo (
  id uuid primary key default gen_random_uuid(),
  titolo text not null check (length(btrim(titolo)) > 0),
  contenuto jsonb not null check (jsonb_typeof(contenuto) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.canti_con_accordi (
  canto_id uuid primary key references public.canti_solo_testo(id) on delete cascade,
  contenuto jsonb not null check (jsonb_typeof(contenuto) = 'array'),
  updated_at timestamptz not null default now()
);

create table public.libretti (
  id uuid primary key default gen_random_uuid(),
  titolo_riga_1 text not null check (length(btrim(titolo_riga_1)) > 0),
  titolo_riga_2 text not null check (length(btrim(titolo_riga_2)) > 0),
  intestazione text not null,
  nome_gruppo text not null,
  pubblicato boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.libretto_canti (
  id uuid primary key default gen_random_uuid(),
  libretto_id uuid not null references public.libretti(id) on delete cascade,
  canto_id uuid not null references public.canti_solo_testo(id),
  canto_con_accordi_id uuid references public.canti_con_accordi(canto_id),
  posizione integer not null check (posizione > 0),
  versione text not null check (versione in ('solo_testo', 'con_accordi')),
  constraint versione_canto_valida check (
    (versione = 'solo_testo' and canto_con_accordi_id is null)
    or (versione = 'con_accordi' and canto_con_accordi_id is not null
      and canto_con_accordi_id = canto_id)
  ),
  constraint libretto_posizione_unica unique (libretto_id, posizione)
    deferrable initially deferred
);

alter table public.canti_solo_testo enable row level security;
alter table public.canti_con_accordi enable row level security;
alter table public.libretti enable row level security;
alter table public.libretto_canti enable row level security;