create function public.salva_canto(p_id uuid, p_titolo text, p_contenuto jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  stanza jsonb;
  riga jsonb;
  frammento jsonb;
  righe_pulite jsonb;
  riga_pulita jsonb;
  contenuto_pulito jsonb := '[]'::jsonb;
  contiene_accordi boolean := false;
  riga_ha_accordi boolean;
  riga_ha_testo boolean;
  v_canto_id uuid := coalesce(p_id, gen_random_uuid());
begin
  if auth.uid() is null then
    raise exception 'Accesso richiesto' using errcode = '42501';
  end if;
  if p_titolo is null or length(btrim(p_titolo)) = 0 then
    raise exception 'Il titolo è obbligatorio' using errcode = '22023';
  end if;
  if jsonb_typeof(p_contenuto) is distinct from 'array' then
    raise exception 'Contenuto non valido' using errcode = '22023';
  end if;

  for stanza in select value from jsonb_array_elements(p_contenuto) loop
    if jsonb_typeof(stanza) is distinct from 'object'
      or coalesce(stanza ->> 'tipo', '') not in ('strofa', 'ritornello', 'speciale')
      or jsonb_typeof(stanza -> 'righe') is distinct from 'array' then
      raise exception 'Sezione non valida' using errcode = '22023';
    end if;
    righe_pulite := '[]'::jsonb;

    for riga in select value from jsonb_array_elements(stanza -> 'righe') loop
      if jsonb_typeof(riga) is distinct from 'array' then
        raise exception 'Riga non valida' using errcode = '22023';
      end if;
      riga_pulita := '[]'::jsonb;
      riga_ha_accordi := false;
      riga_ha_testo := false;

      for frammento in select value from jsonb_array_elements(riga) loop
        if jsonb_typeof(frammento) is distinct from 'object'
          or coalesce(frammento ->> 'tipo', '') not in ('testo', 'accordo')
          or jsonb_typeof(frammento -> 'valore') is distinct from 'string' then
          raise exception 'Frammento non valido' using errcode = '22023';
        end if;
        if frammento ->> 'tipo' = 'accordo' then
          contiene_accordi := true;
          riga_ha_accordi := true;
        else
          riga_pulita := riga_pulita || jsonb_build_array(frammento);
          riga_ha_testo := riga_ha_testo or length(btrim(frammento ->> 'valore')) > 0;
        end if;
      end loop;

      if not riga_ha_accordi or riga_ha_testo then
        righe_pulite := righe_pulite || jsonb_build_array(riga_pulita);
      end if;
    end loop;

    contenuto_pulito := contenuto_pulito
      || jsonb_build_array(jsonb_set(stanza, '{righe}', righe_pulite));
  end loop;

  if p_id is null then
    insert into public.canti_solo_testo (id, titolo, contenuto)
    values (v_canto_id, p_titolo, contenuto_pulito);
  else
    update public.canti_solo_testo
      set titolo = p_titolo, contenuto = contenuto_pulito, updated_at = now()
      where id = v_canto_id;
    if not found then
      raise exception 'Canto non trovato' using errcode = 'P0002';
    end if;
  end if;

  if contiene_accordi then
    insert into public.canti_con_accordi (canto_id, contenuto)
    values (v_canto_id, p_contenuto)
    on conflict (canto_id) do update
      set contenuto = excluded.contenuto, updated_at = now();
  else
    delete from public.canti_con_accordi where canto_id = v_canto_id;
  end if;

  return v_canto_id;
end
$$;

revoke all on function public.salva_canto(uuid, text, jsonb) from public, anon;
grant execute on function public.salva_canto(uuid, text, jsonb) to authenticated;
revoke insert, update, delete on public.canti_solo_testo, public.canti_con_accordi from anon, authenticated;