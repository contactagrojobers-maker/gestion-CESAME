# Gestion CESAME — Centre de Formation Professionnelle

Application de gestion (scolarité, notes, paiements, formateurs, etc.) migrée depuis un artefact
Claude vers une vraie application web : **GitHub + Vercel + Supabase**, gratuit.

---

## 1. Configurer Supabase (la base de données)

1. Va sur [supabase.com](https://supabase.com) → ton projet (ou crée-en un, région "Europe" recommandée).
2. Dans le menu de gauche : **SQL Editor** → **New query**.
3. Ouvre le fichier `supabase/schema.sql` de ce projet, copie tout son contenu, colle-le dans l'éditeur, clique **Run**.
   - Ça crée la table `kv_store` qui contiendra toutes tes données (apprenants, notes, paiements, etc.).
4. Va dans **Project Settings** (icône engrenage) → **API**.
   - Copie l'**URL du projet** (`Project URL`)
   - Copie la clé **anon public** (`anon public key`)
   - Garde-les de côté, tu en auras besoin à l'étape 3.

## 2. Mettre le code sur GitHub

1. Va sur [github.com](https://github.com) → **New repository** → nomme-le par exemple `gestion-cesame` → **Create repository**.
2. Sur ton ordinateur, dans le dossier de ce projet, ouvre un terminal et tape :
   ```bash
   git init
   git add .
   git commit -m "Version initiale"
   git branch -M main
   git remote add origin https://github.com/TON-COMPTE/gestion-cesame.git
   git push -u origin main
   ```
   (Remplace `TON-COMPTE` par ton nom d'utilisateur GitHub — l'URL exacte est affichée sur la page de ton nouveau dépôt.)

## 3. Déployer sur Vercel

1. Va sur [vercel.com](https://vercel.com) → **Add New** → **Project**.
2. Choisis **Import Git Repository** et sélectionne le dépôt `gestion-cesame` que tu viens de créer.
3. Vercel détecte automatiquement qu'il s'agit d'un projet Vite — laisse les réglages par défaut.
4. Avant de cliquer sur "Deploy", ouvre la section **Environment Variables** et ajoute :
   - `VITE_SUPABASE_URL` → colle l'URL copiée à l'étape 1
   - `VITE_SUPABASE_ANON_KEY` → colle la clé anon copiée à l'étape 1
5. Clique **Deploy**. Après 1-2 minutes, ton application est en ligne avec une URL du type `gestion-cesame.vercel.app`.

## 4. Mettre à jour l'application plus tard

À chaque fois que tu veux une nouvelle version (nouvelle fonctionnalité, correction) :
1. Le code modifié est envoyé sur GitHub (`git add .` / `git commit` / `git push`).
2. Vercel redéploie automatiquement en 1-2 minutes.
3. **Aucune donnée n'est jamais touchée** — elle vit uniquement dans Supabase, complètement séparée du code.

## 5. Tester en local (optionnel, si tu as Node.js installé)

```bash
npm install
cp .env.example .env
# puis remplis .env avec tes vraies valeurs Supabase
npm run dev
```

---

## Important — sécurité actuelle

Le fichier `supabase/schema.sql` autorise **temporairement** n'importe quel visiteur à lire/écrire
les données (même niveau de sécurité que l'ancienne version : codes d'accès côté interface
uniquement). C'est volontaire, pour migrer sans tout casser d'un coup.

**Prochaine étape recommandée** : activer Supabase Auth (comptes individuels par formateur,
scolarité, chef, promoteur) puis restreindre les règles d'accès à la base en fonction de
l'utilisateur connecté. Cela permettra une vraie sécurité, contrairement aux simples codes
partagés actuels.

## Structure du projet

```
gestion-cesame/
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── .env.example
├── supabase/
│   └── schema.sql          ← à exécuter dans Supabase (une seule fois)
└── src/
    ├── main.jsx
    ├── App.jsx              ← toute l'application (identique à la version Claude, storage adapté)
    ├── index.css
    └── supabaseClient.js
```
