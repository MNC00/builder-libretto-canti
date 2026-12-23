SET local check_function_bodies = off;

CREATE OR REPLACE FUNCTION private.elimina_canto (
  p_id uuid
)
  RETURNS uuid
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
    declare
      v_libretti uuid[];
    begin
      if auth.uid() is null then
        raise exception 'Accesso richiesto' using errcode = '42501';
      end if;

      perform 1 from public.canti_solo_testo where id = p_id for update;
      if not found then
        raise exception 'Canto non trovato' using errcode = 'P0002';
      end if;

      perform l.id from public.libretti l
      where exists (select 1 from public.libretto_canti lc where lc.libretto_id = l.id and lc.canto_id = p_id)
      order by l.id for update;

      select coalesce(array_agg(distinct libretto_id), array[]::uuid[]) into v_libretti
      from public.libretto_canti where canto_id = p_id;
      delete from public.libretto_canti where canto_id = p_id;

      set constraints public.libretto_posizione_unica deferred;
      update public.libretto_canti lc set posizione = ordinati.nuova_posizione
      from (
        select id, row_number() over (partition by libretto_id order by posizione)::integer as nuova_posizione
        from public.libretto_canti where libretto_id = any(v_libretti)
      ) ordinati
      where lc.id = ordinati.id and lc.posizione <> ordinati.nuova_posizione;

      delete from public.canti_solo_testo where id = p_id;
      return p_id;
    end
    $function$;

CREATE OR REPLACE FUNCTION public.elimina_canto (
  p_id uuid
)
  RETURNS uuid
  LANGUAGE sql
  SET search_path TO ''
  AS $function$ select private.elimina_canto(p_id) $function$;

REVOKE ALL ON FUNCTION "public"."elimina_canto"(uuid) FROM PUBLIC, "anon";

CREATE INDEX importazioni_canti_canto_id_idx ON public.importazioni_canti USING btree (canto_id);

CREATE INDEX libretto_canti_canto_id_idx ON public.libretto_canti USING btree (canto_id);

REVOKE ALL ON FUNCTION "private"."elimina_canto"(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "private"."elimina_canto"(uuid) TO "authenticated";

GRANT EXECUTE ON FUNCTION "public"."elimina_canto"(uuid) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."elimina_canto"(uuid) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."elimina_canto"(uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."elimina_canto"(uuid) TO "service_role";
