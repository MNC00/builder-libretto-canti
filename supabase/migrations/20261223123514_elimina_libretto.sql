SET local check_function_bodies = off;

CREATE SCHEMA "private";

CREATE OR REPLACE FUNCTION private.elimina_libretto (
  p_id uuid
)
  RETURNS uuid
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
    declare v_id uuid;
    begin
      if auth.uid() is null then
        raise exception 'Accesso richiesto' using errcode = '42501';
      end if;
      delete from public.libretti where id = p_id returning id into v_id;
      if v_id is null then
        raise exception 'Libretto non trovato' using errcode = 'P0002';
      end if;
      return v_id;
    end
    $function$;

CREATE OR REPLACE FUNCTION public.elimina_libretto (
  p_id uuid
)
  RETURNS uuid
  LANGUAGE sql
  SET search_path TO ''
  AS $function$ select private.elimina_libretto(p_id) $function$;

REVOKE ALL ON FUNCTION "public"."elimina_libretto"(uuid) FROM PUBLIC, "anon";

REVOKE ALL ON FUNCTION "private"."elimina_libretto"(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "private"."elimina_libretto"(uuid) TO "authenticated";

GRANT EXECUTE ON FUNCTION "public"."elimina_libretto"(uuid) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."elimina_libretto"(uuid) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."elimina_libretto"(uuid) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."elimina_libretto"(uuid) TO "service_role";

GRANT USAGE ON SCHEMA "private" TO "authenticated";

