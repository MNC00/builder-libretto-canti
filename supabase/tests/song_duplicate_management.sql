begin;

select set_config('test.keep', gen_random_uuid()::text, true);
select set_config('test.discard', gen_random_uuid()::text, true);
select set_config('test.replace', gen_random_uuid()::text, true);
select set_config('test.first', gen_random_uuid()::text, true);
select set_config('test.second', gen_random_uuid()::text, true);
select set_config('test.third', gen_random_uuid()::text, true);
select set_config('test.request', gen_random_uuid()::text, true);
insert into public.canti_solo_testo(id, titolo, contenuto) values
  (current_setting('test.keep')::uuid, 'Da mantenere', '[]'),
  (current_setting('test.discard')::uuid, 'Da unire', '[]'),
  (current_setting('test.replace')::uuid, 'Da sostituire', '[]');
insert into public.canti_con_accordi(canto_id, contenuto) values
  (current_setting('test.discard')::uuid, '[]'),
  (current_setting('test.replace')::uuid, '[]');
insert into public.libretti(id, titolo_riga_1, titolo_riga_2, intestazione, nome_gruppo, pubblicato) values
  (current_setting('test.first')::uuid, 'Primo', 'Test', '', '', true),
  (current_setting('test.second')::uuid, 'Secondo', 'Test', '', '', false),
  (current_setting('test.third')::uuid, 'Terzo', 'Test', '', '', false);
insert into public.libretto_canti(libretto_id, canto_id, canto_con_accordi_id, posizione, versione) values
  (current_setting('test.first')::uuid, current_setting('test.keep')::uuid, null, 1, 'solo_testo'),
  (current_setting('test.first')::uuid, current_setting('test.discard')::uuid, current_setting('test.discard')::uuid, 2, 'con_accordi'),
  (current_setting('test.second')::uuid, current_setting('test.discard')::uuid, null, 1, 'solo_testo'),
  (current_setting('test.second')::uuid, current_setting('test.discard')::uuid, null, 2, 'solo_testo'),
  (current_setting('test.third')::uuid, current_setting('test.discard')::uuid, current_setting('test.discard')::uuid, 1, 'con_accordi'),
  (current_setting('test.third')::uuid, current_setting('test.replace')::uuid, current_setting('test.replace')::uuid, 2, 'con_accordi');

set local role anon;
do $$
begin
  begin
    perform public.unisci_canti(current_setting('test.keep')::uuid, current_setting('test.discard')::uuid);
    raise exception 'Unione anonima permessa';
  exception when insufficient_privilege then null;
  end;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub', gen_random_uuid()::text, true);
do $$
declare
  v_contenuto jsonb := '[{"tipo":"strofa","righe":[[{"tipo":"accordo","valore":"Do"},{"tipo":"testo","valore":"Testo"}]]}]';
begin
  if public.sostituisci_canto_importato(current_setting('test.request')::uuid, current_setting('test.replace')::uuid, 'Nuovo', v_contenuto) <> current_setting('test.replace')::uuid then
    raise exception 'ID sostituito non mantenuto';
  end if;
  if public.sostituisci_canto_importato(current_setting('test.request')::uuid, current_setting('test.replace')::uuid, 'Ignorato', v_contenuto) <> current_setting('test.replace')::uuid
    or (select titolo from public.canti_solo_testo where id = current_setting('test.replace')::uuid) <> 'Nuovo'
    or not exists (select 1 from public.canti_con_accordi where canto_id = current_setting('test.replace')::uuid)
    or (select contenuto from public.canti_solo_testo where id = current_setting('test.replace')::uuid)::text like '%accordo%' then
    raise exception 'Sostituzione o ripetizione non corretta';
  end if;
  begin
    perform public.sostituisci_canto_importato(current_setting('test.request')::uuid, current_setting('test.keep')::uuid, 'Errato', v_contenuto);
    raise exception 'Richiesta riutilizzata per un altro canto';
  exception when invalid_parameter_value then null;
  end;
  perform public.sostituisci_canto_importato(gen_random_uuid(), current_setting('test.replace')::uuid, 'Solo testo',
    '[{"tipo":"strofa","righe":[[{"tipo":"testo","valore":"Testo"}]]}]');
  if exists (select 1 from public.canti_con_accordi where canto_id = current_setting('test.replace')::uuid)
    or not exists (select 1 from public.libretto_canti where canto_id = current_setting('test.replace')::uuid and versione = 'solo_testo' and canto_con_accordi_id is null) then
    raise exception 'Sostituzione senza accordi non preserva i riferimenti';
  end if;
  if public.unisci_canti(current_setting('test.keep')::uuid, current_setting('test.discard')::uuid) <> current_setting('test.keep')::uuid then
    raise exception 'ID mantenuto non confermato';
  end if;
  if exists (select 1 from public.canti_solo_testo where id = current_setting('test.discard')::uuid)
    or exists (select 1 from public.libretto_canti where canto_id = current_setting('test.discard')::uuid)
    or (select count(*) from public.libretto_canti where libretto_id = current_setting('test.first')::uuid) <> 1
    or (select count(*) from public.libretto_canti where libretto_id = current_setting('test.second')::uuid and canto_id = current_setting('test.keep')::uuid) <> 2
    or not exists (select 1 from public.libretto_canti where libretto_id = current_setting('test.third')::uuid and canto_id = current_setting('test.keep')::uuid and versione = 'solo_testo' and canto_con_accordi_id is null) then
    raise exception 'Unione o riferimenti non corretti';
  end if;
end $$;
rollback;
