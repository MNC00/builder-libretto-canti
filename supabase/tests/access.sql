begin;

select set_config('test.song_id', gen_random_uuid()::text, true);
select set_config('test.public_id', gen_random_uuid()::text, true);
select set_config('test.draft_id', gen_random_uuid()::text, true);

insert into public.canti_solo_testo (id, titolo, contenuto)
values (current_setting('test.song_id')::uuid, 'Canto di prova', '[]');
insert into public.libretti (id, titolo_riga_1, titolo_riga_2, intestazione, nome_gruppo, pubblicato)
values
  (current_setting('test.public_id')::uuid, 'Pubblico', 'Prova', 'Evento', 'Gruppo', true),
  (current_setting('test.draft_id')::uuid, 'Bozza', 'Prova', 'Evento', 'Gruppo', false);
insert into public.libretto_canti (libretto_id, canto_id, posizione, versione)
values
  (current_setting('test.public_id')::uuid, current_setting('test.song_id')::uuid, 1, 'solo_testo'),
  (current_setting('test.draft_id')::uuid, current_setting('test.song_id')::uuid, 1, 'solo_testo');

set local role anon;
do $$
begin
  if (select count(*) from public.canti_solo_testo where id = current_setting('test.song_id')::uuid) <> 1
    or (select count(*) from public.libretti where id = current_setting('test.public_id')::uuid) <> 1
    or (select count(*) from public.libretto_canti where libretto_id = current_setting('test.public_id')::uuid) <> 1
    or (select count(*) from public.libretti where id = current_setting('test.draft_id')::uuid) <> 0
    or (select count(*) from public.libretto_canti where libretto_id = current_setting('test.draft_id')::uuid) <> 0 then
    raise exception 'Visibilità pubblica non corretta';
  end if;
  begin
    insert into public.libretti (titolo_riga_1, titolo_riga_2, intestazione, nome_gruppo)
    values ('Non', 'salvare', '', '');
    raise exception 'Scrittura anonima permessa';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.libretti where id = current_setting('test.public_id')::uuid;
    raise exception 'Eliminazione anonima permessa';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.libretti where id = current_setting('test.draft_id')::uuid;
    raise exception 'Eliminazione anonima della bozza permessa';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.elimina_libretto(current_setting('test.public_id')::uuid);
    raise exception 'Eliminazione anonima tramite funzione permessa';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.salva_canto(null, 'Non salvare', '[]');
    raise exception 'Salvataggio anonimo permesso';
  exception when insufficient_privilege then null;
  end;
end
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '', true);
do $$
begin
  begin
    perform public.elimina_libretto(current_setting('test.public_id')::uuid);
    raise exception 'Eliminazione senza identità permessa';
  exception when insufficient_privilege then null;
  end;
end
$$;
select set_config('request.jwt.claim.sub', gen_random_uuid()::text, true);
do $$
begin
  if (select count(*) from public.libretti where id = current_setting('test.draft_id')::uuid) <> 1
    or (select count(*) from public.libretto_canti where libretto_id = current_setting('test.draft_id')::uuid) <> 1 then
    raise exception 'Bozza non accessibile al gestore';
  end if;
  perform public.salva_libretto(current_setting('test.draft_id')::uuid, jsonb_build_object(
    'titolo_riga_1', 'Bozza', 'titolo_riga_2', 'Prova', 'intestazione', 'Evento',
    'nome_gruppo', 'Gruppo aggiornato', 'pubblicato', false,
    'canti', jsonb_build_array(jsonb_build_object('id', current_setting('test.song_id'), 'versione', 'solo_testo'))
  ));
  perform public.salva_canto(null, 'Canto autenticato', '[]');
  begin
    delete from public.libretti where id = current_setting('test.public_id')::uuid;
    raise exception 'Eliminazione diretta permessa';
  exception when insufficient_privilege then null;
  end;
  if public.elimina_libretto(current_setting('test.public_id')::uuid) <> current_setting('test.public_id')::uuid then
    raise exception 'Conferma eliminazione non corretta';
  end if;
  if exists (select 1 from public.libretti where id = current_setting('test.public_id')::uuid)
    or exists (select 1 from public.libretto_canti where libretto_id = current_setting('test.public_id')::uuid)
    or not exists (select 1 from public.canti_solo_testo where id = current_setting('test.song_id')::uuid) then
    raise exception 'Eliminazione del libretto non corretta';
  end if;
  begin
    perform public.elimina_libretto(current_setting('test.public_id')::uuid);
    raise exception 'Eliminazione inesistente confermata';
  exception when no_data_found then null;
  end;
  if public.elimina_libretto(current_setting('test.draft_id')::uuid) <> current_setting('test.draft_id')::uuid
    or not exists (select 1 from public.canti_solo_testo where id = current_setting('test.song_id')::uuid) then
    raise exception 'Eliminazione bozza non corretta';
  end if;
  begin
    update public.canti_solo_testo set titolo = 'Modifica diretta vietata'
    where id = current_setting('test.song_id')::uuid;
    raise exception 'Modifica diretta del canto permessa';
  exception when insufficient_privilege then null;
  end;
end
$$;

rollback;
