begin;

do $$
declare
  first_song uuid := gen_random_uuid();
  second_song uuid := gen_random_uuid();
  booklet uuid;
  payload jsonb;
begin
  if has_function_privilege('anon', 'public.salva_libretto(uuid,jsonb)', 'execute') then
    raise exception 'Modifica anonima permessa';
  end if;
  perform set_config('request.jwt.claim.sub', gen_random_uuid()::text, true);
  insert into public.canti_solo_testo (id, titolo, contenuto)
  values (first_song, 'Primo', '[]'), (second_song, 'Secondo', '[]');
  insert into public.canti_con_accordi (canto_id, contenuto) values (first_song, '[]');

  payload := jsonb_build_object(
    'titolo_riga_1', 'Titolo', 'titolo_riga_2', 'Seconda riga',
    'intestazione', 'Evento', 'nome_gruppo', 'Gruppo', 'pubblicato', false,
    'canti', jsonb_build_array(
      jsonb_build_object('id', first_song, 'versione', 'con_accordi'),
      jsonb_build_object('id', second_song, 'versione', 'solo_testo')
    )
  );
  booklet := public.salva_libretto(null, payload);
  if (select count(*) from public.libretto_canti where libretto_id = booklet) <> 2 then
    raise exception 'Canti mancanti';
  end if;
  if not (select per_musicisti from public.libretti where id = booklet) then
    raise exception 'Modalità musicisti non dedotta dal libretto esistente';
  end if;
  payload := jsonb_set(payload, '{canti}', jsonb_build_array(
    jsonb_build_object('id', second_song, 'versione', 'solo_testo'),
    jsonb_build_object('id', first_song, 'versione', 'con_accordi')
  ));
  payload := jsonb_set(payload, '{pubblicato}', 'true');
  perform public.salva_libretto(booklet, payload);
  if (select canto_id from public.libretto_canti where libretto_id = booklet and posizione = 1) <> second_song
    or not (select pubblicato from public.libretti where id = booklet) then
    raise exception 'Ordine o pubblicazione errati';
  end if;

  begin
    perform public.salva_libretto(booklet, jsonb_set(payload, '{canti}',
      jsonb_build_array(jsonb_build_object('id', second_song, 'versione', 'con_accordi'))));
    raise exception 'Versione non disponibile accettata';
  exception when foreign_key_violation then null;
  end;
  if (select count(*) from public.libretto_canti where libretto_id = booklet) <> 2
    or (select canto_id from public.libretto_canti where libretto_id = booklet and posizione = 1) <> second_song then
    raise exception 'Libretto alterato dopo un errore';
  end if;

  payload := jsonb_set(payload, '{per_musicisti}', 'true');
  payload := jsonb_set(payload, '{canti}', '[]');
  perform public.salva_libretto(booklet, payload);
  if not (select per_musicisti from public.libretti where id = booklet) then
    raise exception 'Modalità musicisti non conservata per libretto vuoto';
  end if;
  payload := jsonb_set(payload, '{per_musicisti}', 'false');
  perform public.salva_libretto(booklet, payload);
  if (select per_musicisti from public.libretti where id = booklet) then
    raise exception 'Modalità solo testo non salvata';
  end if;
  begin
    perform public.salva_libretto(booklet, jsonb_set(payload, '{per_musicisti}', '"true"'));
    raise exception 'Modalità musicisti non valida accettata';
  exception when invalid_parameter_value then null;
  end;
  payload := jsonb_set(payload, '{modalita}', '"misto"');
  payload := jsonb_set(payload, '{canti}', jsonb_build_array(
    jsonb_build_object('id', first_song, 'versione', 'solo_testo'),
    jsonb_build_object('id', first_song, 'versione', 'con_accordi')
  ));
  perform public.salva_libretto(booklet, payload);
  if (select modalita from public.libretti where id = booklet) <> 'misto'
    or (select count(distinct versione) from public.libretto_canti where libretto_id = booklet) <> 2 then
    raise exception 'Modalità mista o versioni non salvate';
  end if;
  begin
    perform public.salva_libretto(booklet, jsonb_set(payload, '{modalita}', '"errore"'));
    raise exception 'Modalità non valida accettata';
  exception when invalid_parameter_value then null;
  end;
end
$$;

rollback;
