create function public.salva_libretto(p_id uuid, p_dati jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := coalesce(p_id, gen_random_uuid());
begin
  if auth.uid() is null then
    raise exception 'Accesso richiesto' using errcode = '42501';
  end if;
  if jsonb_typeof(p_dati) is distinct from 'object'
    or jsonb_typeof(p_dati -> 'canti') is distinct from 'array'
    or jsonb_typeof(p_dati -> 'pubblicato') is distinct from 'boolean'
    or jsonb_typeof(p_dati -> 'titolo_riga_1') is distinct from 'string'
    or jsonb_typeof(p_dati -> 'titolo_riga_2') is distinct from 'string'
    or jsonb_typeof(p_dati -> 'intestazione') is distinct from 'string'
    or jsonb_typeof(p_dati -> 'nome_gruppo') is distinct from 'string' then
    raise exception 'Dati libretto non validi' using errcode = '22023';
  end if;

  if p_id is null then
    insert into public.libretti (id, titolo_riga_1, titolo_riga_2, intestazione, nome_gruppo, pubblicato)
    values (v_id, p_dati ->> 'titolo_riga_1', p_dati ->> 'titolo_riga_2',
      p_dati ->> 'intestazione', p_dati ->> 'nome_gruppo', (p_dati ->> 'pubblicato')::boolean);
  else
    update public.libretti set
      titolo_riga_1 = p_dati ->> 'titolo_riga_1',
      titolo_riga_2 = p_dati ->> 'titolo_riga_2',
      intestazione = p_dati ->> 'intestazione',
      nome_gruppo = p_dati ->> 'nome_gruppo',
      pubblicato = (p_dati ->> 'pubblicato')::boolean,
      updated_at = now()
    where id = v_id;
    if not found then
      raise exception 'Libretto non trovato' using errcode = 'P0002';
    end if;
    delete from public.libretto_canti where libretto_id = v_id;
  end if;

  insert into public.libretto_canti (libretto_id, canto_id, canto_con_accordi_id, posizione, versione)
  select v_id, (item.value ->> 'id')::uuid,
    case when item.value ->> 'versione' = 'con_accordi' then (item.value ->> 'id')::uuid end,
    item.ordinality::integer, item.value ->> 'versione'
  from jsonb_array_elements(p_dati -> 'canti') with ordinality as item(value, ordinality);

  return v_id;
end
$$;

revoke all on function public.salva_libretto(uuid, jsonb) from public, anon;
grant execute on function public.salva_libretto(uuid, jsonb) to authenticated;
revoke insert, update, delete on public.libretti, public.libretto_canti from anon, authenticated;