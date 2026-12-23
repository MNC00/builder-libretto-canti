create table public.todos (
  id bigint generated always as identity primary key,
  title text not null
);

alter table public.todos enable row level security;
revoke all on public.todos from anon, authenticated;
grant select on public.todos to anon, authenticated;

create policy "Public can read connection test"
  on public.todos for select to anon, authenticated
  using (true);

insert into public.todos (title) values ('Verifica connessione');