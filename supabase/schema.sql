-- À exécuter une seule fois dans Supabase : Dashboard > SQL Editor > New query > Run

create table if not exists kv_store (
  key text primary key,
  value jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- Active la sécurité au niveau des lignes (obligatoire sur Supabase)
alter table kv_store enable row level security;

-- IMPORTANT — Note de sécurité :
-- Cette politique autorise n'importe qui possédant la clé publique "anon" (donc n'importe quel
-- visiteur de l'app) à lire ET écrire toutes les données. C'est le même niveau de sécurité que
-- l'ancienne version (codes d'accès côté interface uniquement, pas de vraie authentification
-- par utilisateur). C'est volontaire pour l'instant afin de migrer sans tout casser.
--
-- Prochaine étape recommandée : activer Supabase Auth (comptes individuels par formateur/
-- scolarité/chef/promoteur) puis remplacer ces politiques par des règles vérifiant l'utilisateur
-- connecté. Dis-le à Claude quand tu es prêt pour cette étape.

create policy "Lecture publique (temporaire)"
  on kv_store for select
  using (true);

create policy "Écriture publique (temporaire)"
  on kv_store for all
  using (true)
  with check (true);
