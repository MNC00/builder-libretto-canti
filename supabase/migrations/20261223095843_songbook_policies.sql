revoke all on public.canti_solo_testo, public.canti_con_accordi,
  public.libretti, public.libretto_canti from anon, authenticated;

grant select on public.canti_solo_testo, public.canti_con_accordi,
  public.libretti, public.libretto_canti to anon, authenticated;
grant insert, update, delete on public.libretti, public.libretto_canti to authenticated;

create policy "Archivio testo pubblico"
  on public.canti_solo_testo for select to anon, authenticated using (true);

create policy "Archivio accordi pubblico"
  on public.canti_con_accordi for select to anon, authenticated using (true);

create policy "Libretti pubblicati pubblici"
  on public.libretti for select to anon, authenticated using (pubblicato);

create policy "Gestione libretti autenticata"
  on public.libretti for all to authenticated
  using ((select auth.uid()) is not null)
  with check ((select auth.uid()) is not null);

create policy "Canti dei libretti pubblicati pubblici"
  on public.libretto_canti for select to anon, authenticated
  using (exists (
    select 1 from public.libretti
    where libretti.id = libretto_canti.libretto_id and libretti.pubblicato
  ));

create policy "Gestione canti dei libretti autenticata"
  on public.libretto_canti for all to authenticated
  using ((select auth.uid()) is not null)
  with check ((select auth.uid()) is not null);