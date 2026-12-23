create table public.importazioni_canti (
  utente_id uuid not null,
  richiesta_id uuid not null,
  canto_id uuid not null references public.canti_solo_testo(id) on delete cascade,
  primary key (utente_id, richiesta_id)
);

alter table public.importazioni_canti enable row level security;
revoke all on public.importazioni_canti from public, anon, authenticated;

create function public.importa_canto(p_richiesta_id uuid, p_titolo text, p_contenuto jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_utente_id uuid := auth.uid();
  v_canto_id uuid;
begin
  if v_utente_id is null then
    raise exception 'Accesso richiesto' using errcode = '42501';
  end if;
  if p_richiesta_id is null then
    raise exception 'Identificativo importazione obbligatorio' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtext(v_utente_id::text), hashtext(p_richiesta_id::text));
  select canto_id into v_canto_id from public.importazioni_canti
  where utente_id = v_utente_id and richiesta_id = p_richiesta_id;

  if found then
    return public.salva_canto(v_canto_id, p_titolo, p_contenuto);
  end if;

  v_canto_id := public.salva_canto(null, p_titolo, p_contenuto);
  insert into public.importazioni_canti (utente_id, richiesta_id, canto_id)
  values (v_utente_id, p_richiesta_id, v_canto_id);
  return v_canto_id;
end
$$;

revoke all on function public.importa_canto(uuid, text, jsonb) from public, anon;
grant execute on function public.importa_canto(uuid, text, jsonb) to authenticated;