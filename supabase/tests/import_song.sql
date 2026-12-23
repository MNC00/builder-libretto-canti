begin;

do $$
declare
  request_id uuid := gen_random_uuid();
  first_id uuid;
  second_id uuid;
begin
  if has_function_privilege('anon', 'public.importa_canto(uuid,text,jsonb)', 'execute') then
    raise exception 'Importazione anonima permessa';
  end if;
  perform set_config('request.jwt.claim.sub', gen_random_uuid()::text, true);
  first_id := public.importa_canto(request_id, 'Prima versione', '[]');
  second_id := public.importa_canto(request_id, 'Versione corretta', '[]');
  if first_id <> second_id then
    raise exception 'Il nuovo tentativo ha creato un duplicato';
  end if;
  if (select titolo from public.canti_solo_testo where id = first_id) <> 'Versione corretta' then
    raise exception 'Il nuovo tentativo non ha applicato la correzione';
  end if;
  if (select count(*) from public.importazioni_canti where richiesta_id = request_id) <> 1 then
    raise exception 'Identificativo di importazione duplicato';
  end if;
end
$$;

rollback;
