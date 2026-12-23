begin;

do $$
declare
  song_id uuid := gen_random_uuid();
  other_song_id uuid := gen_random_uuid();
  booklet_id uuid := gen_random_uuid();
begin
  insert into public.canti_solo_testo (id, titolo, contenuto)
  values (song_id, 'Canto di prova', '[]');
  insert into public.canti_con_accordi (canto_id, contenuto)
  values (song_id, '[]');
  insert into public.libretti (id, titolo_riga_1, titolo_riga_2, intestazione, nome_gruppo)
  values (booklet_id, 'Titolo', 'Seconda riga', 'Evento', 'Gruppo');
  insert into public.libretto_canti (libretto_id, canto_id, canto_con_accordi_id, posizione, versione)
  values (booklet_id, song_id, song_id, 1, 'con_accordi');

  begin
    insert into public.canti_con_accordi (canto_id, contenuto)
    values (other_song_id, '[]');
    raise exception 'Vincolo sulla versione con accordi assente';
  exception when foreign_key_violation then null;
  end;

  begin
    insert into public.libretto_canti (libretto_id, canto_id, posizione, versione)
    values (booklet_id, song_id, 0, 'solo_testo');
    raise exception 'Vincolo sulla posizione assente';
  exception when check_violation then null;
  end;

  begin
    insert into public.libretto_canti (libretto_id, canto_id, posizione, versione)
    values (booklet_id, song_id, 2, 'con_accordi');
    raise exception 'Vincolo sulla versione scelta assente';
  exception when check_violation then null;
  end;

  begin
    set constraints libretto_posizione_unica immediate;
    insert into public.libretto_canti (libretto_id, canto_id, posizione, versione)
    values (booklet_id, song_id, 1, 'solo_testo');
    raise exception 'Vincolo sulle posizioni duplicate assente';
  exception when unique_violation then null;
  end;
end
$$;

rollback;
