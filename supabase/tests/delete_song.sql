begin;

select set_config('test.target', gen_random_uuid()::text, true);
select set_config('test.first', gen_random_uuid()::text, true);
select set_config('test.last', gen_random_uuid()::text, true);
select set_config('test.published', gen_random_uuid()::text, true);
select set_config('test.draft', gen_random_uuid()::text, true);

insert into public.canti_solo_testo (id, titolo, contenuto) values
  (current_setting('test.target')::uuid, 'Da eliminare', '[]'),
  (current_setting('test.first')::uuid, 'Primo', '[]'),
  (current_setting('test.last')::uuid, 'Ultimo', '[]');
insert into public.canti_con_accordi (canto_id, contenuto)
values (current_setting('test.target')::uuid, '[]');
insert into public.importazioni_canti (utente_id, richiesta_id, canto_id)
values (gen_random_uuid(), gen_random_uuid(), current_setting('test.target')::uuid);
insert into public.libretti (id, titolo_riga_1, titolo_riga_2, intestazione, nome_gruppo, pubblicato) values
  (current_setting('test.published')::uuid, 'Pubblico', 'Prova', '', '', true),
  (current_setting('test.draft')::uuid, 'Bozza', 'Prova', '', '', false);
insert into public.libretto_canti (libretto_id, canto_id, canto_con_accordi_id, posizione, versione) values
  (current_setting('test.published')::uuid, current_setting('test.first')::uuid, null, 1, 'solo_testo'),
  (current_setting('test.published')::uuid, current_setting('test.target')::uuid, current_setting('test.target')::uuid, 2, 'con_accordi'),
  (current_setting('test.published')::uuid, current_setting('test.target')::uuid, null, 3, 'solo_testo'),
  (current_setting('test.published')::uuid, current_setting('test.last')::uuid, null, 4, 'solo_testo'),
  (current_setting('test.draft')::uuid, current_setting('test.target')::uuid, null, 1, 'solo_testo'),
  (current_setting('test.draft')::uuid, current_setting('test.first')::uuid, null, 2, 'solo_testo');

set local role anon;
do $$
begin
  begin
    perform public.elimina_canto(current_setting('test.target')::uuid);
    raise exception 'Eliminazione anonima permessa';
  exception when insufficient_privilege then null;
  end;
end
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '', true);
do $$
begin
  begin
    perform public.elimina_canto(current_setting('test.target')::uuid);
    raise exception 'Eliminazione senza identità permessa';
  exception when insufficient_privilege then null;
  end;
end
$$;
select set_config('request.jwt.claim.sub', gen_random_uuid()::text, true);
do $$
begin
  begin
    delete from public.canti_solo_testo where id = current_setting('test.target')::uuid;
    raise exception 'Eliminazione diretta permessa';
  exception when insufficient_privilege then null;
  end;
  if public.elimina_canto(current_setting('test.target')::uuid) <> current_setting('test.target')::uuid then
    raise exception 'Conferma eliminazione non corretta';
  end if;
  begin
    perform public.elimina_canto(current_setting('test.target')::uuid);
    raise exception 'Eliminazione inesistente confermata';
  exception when no_data_found then null;
  end;
  if exists (select 1 from public.canti_solo_testo where id = current_setting('test.target')::uuid)
    or exists (select 1 from public.canti_con_accordi where canto_id = current_setting('test.target')::uuid)
    or exists (select 1 from public.libretto_canti where canto_id = current_setting('test.target')::uuid)
    or (select count(*) from public.libretti where id in (current_setting('test.published')::uuid, current_setting('test.draft')::uuid)) <> 2
    or (select count(*) from public.canti_solo_testo where id in (current_setting('test.first')::uuid, current_setting('test.last')::uuid)) <> 2
    or not exists (select 1 from public.libretto_canti where libretto_id = current_setting('test.published')::uuid and canto_id = current_setting('test.first')::uuid and posizione = 1)
    or not exists (select 1 from public.libretto_canti where libretto_id = current_setting('test.published')::uuid and canto_id = current_setting('test.last')::uuid and posizione = 2)
    or not exists (select 1 from public.libretto_canti where libretto_id = current_setting('test.draft')::uuid and canto_id = current_setting('test.first')::uuid and posizione = 1) then
    raise exception 'Eliminazione o rinumerazione non corretta';
  end if;
end
$$;
reset role;
do $$
begin
  if exists (select 1 from public.importazioni_canti where canto_id = current_setting('test.target')::uuid) then
    raise exception 'Identificativo di importazione non eliminato';
  end if;
end
$$;
rollback;
