create function private.sostituisci_canto_importato(
  p_richiesta_id uuid, p_id uuid, p_titolo text, p_contenuto jsonb
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_esistente uuid;
  v_accordi boolean;
begin
  if auth.uid() is null then
    raise exception 'Accesso richiesto' using errcode = '42501';
  end if;
  if p_richiesta_id is null or p_id is null then
    raise exception 'Identificativo mancante' using errcode = '22023';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(auth.uid()::text), pg_catalog.hashtext(p_richiesta_id::text));
  select canto_id into v_esistente from public.importazioni_canti
  where utente_id = auth.uid() and richiesta_id = p_richiesta_id;
  if found then
    if v_esistente <> p_id then
      raise exception 'Richiesta già utilizzata per un altro canto' using errcode = '22023';
    end if;
    return v_esistente;
  end if;

  perform 1 from public.canti_solo_testo where id = p_id for update;
  if not found then
    raise exception 'Canto non trovato' using errcode = 'P0002';
  end if;
  select exists (
    select 1 from pg_catalog.jsonb_array_elements(p_contenuto) s,
      pg_catalog.jsonb_array_elements(s->'righe') r,
      pg_catalog.jsonb_array_elements(r) f
    where f->>'tipo' = 'accordo'
  ) into v_accordi;
  if not v_accordi then
    perform l.id from public.libretti l
    where exists (select 1 from public.libretto_canti lc where lc.libretto_id = l.id and lc.canto_con_accordi_id = p_id)
    order by l.id for update;
    update public.libretto_canti set versione = 'solo_testo', canto_con_accordi_id = null
    where canto_con_accordi_id = p_id;
  end if;
  perform public.salva_canto(p_id, p_titolo, p_contenuto);
  insert into public.importazioni_canti (utente_id, richiesta_id, canto_id)
  values (auth.uid(), p_richiesta_id, p_id);
  return p_id;
end
$$;

create function public.sostituisci_canto_importato(
  p_richiesta_id uuid, p_id uuid, p_titolo text, p_contenuto jsonb
) returns uuid language sql set search_path = ''
as $$ select private.sostituisci_canto_importato(p_richiesta_id, p_id, p_titolo, p_contenuto) $$;

create function private.unisci_canti(p_mantieni uuid, p_elimina uuid)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  v_libretti uuid[];
  v_accordi boolean;
begin
  if auth.uid() is null then
    raise exception 'Accesso richiesto' using errcode = '42501';
  end if;
  if p_mantieni is null or p_elimina is null or p_mantieni = p_elimina then
    raise exception 'Seleziona due canti distinti' using errcode = '22023';
  end if;
  perform id from public.canti_solo_testo
  where id in (p_mantieni, p_elimina) order by id for update;
  if (select count(*) from public.canti_solo_testo where id in (p_mantieni, p_elimina)) <> 2 then
    raise exception 'Canto non trovato' using errcode = 'P0002';
  end if;
  perform l.id from public.libretti l
  where exists (select 1 from public.libretto_canti lc where lc.libretto_id = l.id and lc.canto_id = p_elimina)
  order by l.id for update;
  select coalesce(array_agg(distinct libretto_id), array[]::uuid[]) into v_libretti
  from public.libretto_canti where canto_id = p_elimina;
  select exists (select 1 from public.canti_con_accordi where canto_id = p_mantieni) into v_accordi;

  delete from public.libretto_canti lc
  where lc.canto_id = p_elimina and exists (
    select 1 from public.libretto_canti presenti
    where presenti.libretto_id = lc.libretto_id and presenti.canto_id = p_mantieni
  );
  update public.libretto_canti
  set canto_id = p_mantieni,
      versione = case when versione = 'con_accordi' and not v_accordi then 'solo_testo' else versione end,
      canto_con_accordi_id = case when versione = 'con_accordi' and v_accordi then p_mantieni else null end
  where canto_id = p_elimina;

  set constraints public.libretto_posizione_unica deferred;
  update public.libretto_canti lc set posizione = ordinati.posizione
  from (
    select id, row_number() over (partition by libretto_id order by posizione)::integer as posizione
    from public.libretto_canti where libretto_id = any(v_libretti)
  ) ordinati where lc.id = ordinati.id and lc.posizione <> ordinati.posizione;
  delete from public.canti_solo_testo where id = p_elimina;
  return p_mantieni;
end
$$;

create function public.unisci_canti(p_mantieni uuid, p_elimina uuid)
returns uuid language sql set search_path = ''
as $$ select private.unisci_canti(p_mantieni, p_elimina) $$;

revoke all on function private.sostituisci_canto_importato(uuid, uuid, text, jsonb) from public, anon;
revoke all on function public.sostituisci_canto_importato(uuid, uuid, text, jsonb) from public, anon;
revoke all on function private.unisci_canti(uuid, uuid) from public, anon;
revoke all on function public.unisci_canti(uuid, uuid) from public, anon;
grant execute on function private.sostituisci_canto_importato(uuid, uuid, text, jsonb) to authenticated;
grant execute on function public.sostituisci_canto_importato(uuid, uuid, text, jsonb) to authenticated;
grant execute on function private.unisci_canti(uuid, uuid) to authenticated;
grant execute on function public.unisci_canti(uuid, uuid) to authenticated;