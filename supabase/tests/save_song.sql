begin;

do $$
declare
  song_id uuid;
  booklet_id uuid := gen_random_uuid();
  original jsonb := '[
    {"tipo":"ritornello","righe":[
      [{"tipo":"accordo","valore":"Do"},{"tipo":"testo","valore":"Canto di prova"}],
      [{"tipo":"accordo","valore":"Sol"}]
    ]}
  ]'::jsonb;
  plain jsonb := '[
    {"tipo":"ritornello","righe":[
      [{"tipo":"testo","valore":"Canto di prova"}]
    ]}
  ]'::jsonb;
  updated_original jsonb := '[
    {"tipo":"speciale","righe":[[
      {"tipo":"testo","valore":"Altro "},
      {"tipo":"accordo","valore":"Re"},
      {"tipo":"testo","valore":"testo"}
    ]]}
  ]'::jsonb;
  updated_plain jsonb := '[
    {"tipo":"speciale","righe":[[
      {"tipo":"testo","valore":"Altro "},
      {"tipo":"testo","valore":"testo"}
    ]]}
  ]'::jsonb;
begin
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', '{}', true);
  begin
    perform public.salva_canto(null, 'Senza accesso', original);
    raise exception 'La funzione non richiede autenticazione';
  exception when insufficient_privilege then null;
  end;
  if has_function_privilege('anon', 'public.salva_canto(uuid,text,jsonb)', 'execute') then
    raise exception 'La funzione è accessibile agli utenti anonimi';
  end if;

  perform set_config('request.jwt.claim.sub', gen_random_uuid()::text, true);
  song_id := public.salva_canto(null, 'Primo titolo', original);
  if (select contenuto from public.canti_solo_testo where id = song_id) is distinct from plain then
    raise exception 'Versione solo testo errata';
  end if;
  if (select contenuto from public.canti_con_accordi where canto_id = song_id) is distinct from original then
    raise exception 'Versione con accordi errata';
  end if;

  perform public.salva_canto(song_id, 'Titolo aggiornato', updated_original);
  if (select titolo from public.canti_solo_testo where id = song_id) <> 'Titolo aggiornato'
    or (select contenuto from public.canti_solo_testo where id = song_id) is distinct from updated_plain
    or (select contenuto from public.canti_con_accordi where canto_id = song_id) is distinct from updated_original then
    raise exception 'Aggiornamento delle versioni errato';
  end if;

  begin
    perform public.salva_canto(song_id, 'Non salvare', '[{"tipo":"ritornello","righe":[[{"tipo":"accordo"}]]}]');
    raise exception 'Contenuto non valido accettato';
  exception when invalid_parameter_value then null;
  end;

  insert into public.libretti (id, titolo_riga_1, titolo_riga_2, intestazione, nome_gruppo)
  values (booklet_id, 'Titolo', 'Seconda riga', 'Evento', 'Gruppo');
  insert into public.libretto_canti (libretto_id, canto_id, canto_con_accordi_id, posizione, versione)
  values (booklet_id, song_id, song_id, 1, 'con_accordi');
  begin
    perform public.salva_canto(song_id, 'Non salvare', plain);
    raise exception 'La rimozione della versione usata è stata accettata';
  exception when foreign_key_violation then null;
  end;
  if (select titolo from public.canti_solo_testo where id = song_id) <> 'Titolo aggiornato'
    or (select contenuto from public.canti_con_accordi where canto_id = song_id) is distinct from updated_original then
    raise exception 'Salvataggio parziale dopo errore';
  end if;

  delete from public.libretto_canti where libretto_id = booklet_id;
  perform public.salva_canto(song_id, 'Senza accordi', plain);
  if exists (select 1 from public.canti_con_accordi where canto_id = song_id) then
    raise exception 'Versione con accordi non rimossa';
  end if;
end
$$;

rollback;
