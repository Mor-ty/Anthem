-- Seed data for local development. Applied by `supabase db reset` / `supabase start`.

insert into public.genres (name) values
  ('Indie'), ('Rock'), ('Pop'), ('Classical'), ('Jazz'), ('Hip-Hop'),
  ('Electronic'), ('Folk'), ('Acoustic'), ('Bollywood'), ('Sufi'),
  ('Blues'), ('Reggae'), ('Metal'), ('R&B'), ('Other')
on conflict (name) do nothing;
