# INDEX DES GUIDES

> Référence rapide pour retrouver les snippets. Chaque fichier est autonome.

---

## 📁 Fichiers disponibles

| Fichier | Contenu |
|---|---|
| `Sujets.md` | ⭐ **Guide par sujet** : nouvelle page, service API, tableau, CSV, modal, toast, form, pagination, KPI |
| `Fonctions.md` | 🧩 **Bibliothèque de 25 fonctions** : format, calcul, tableau, objet, async, validation, génération |
| `Dolibarr-fonctions.md` | 🔌 **Dolibarr 30 sujets** : remises, factures, produits, tiers, commandes, paiements, stocks, proformas, filtres SQL, calculs TVA |
| `React-base.md` | Variables, fonctions, tableaux, destructuring, spread |
| `React-cond.md` | Inputs contrôlés, Map/Filter/Find, boucles, useState, useEffect |
| `React-form.md` | Formulaires complets (text, select, checkbox, radio, submit) |
| `React-hooks.md` | useCallback, useMemo, useRef, useContext, useReducer, custom hooks |
| `React-router.md` | Routes, layouts imbriqués, useParams, useNavigate, useLocation, route protégée |
| `React-api.md` | fetch GET/POST/PUT/DELETE, authentification Bearer, gestion erreurs |
| `React-composants.md` | Props, children, spread, composants réutilisables (bouton, liste, modal) |
| `JS-utils.md` | localStorage, dates, montants (Intl), string, tableau, objet |
| `JS-conditions.md` | if/else, ternaire, switch, rendu conditionnel, `??`, `?.`, `&&` |
| `Tailwind-daisy.md` | Classes Tailwind + composants DaisyUI (card, table, modal, stats, navbar) |
| `commandes.md` | Snippets métier : tri commandes, export CSV, routes protégées |

---

## 🔍 Trouver rapidement un snippet

### Fonction utilitaire (format, calcul, tri, validation...)
→ `Fonctions.md` 🧩

### Nouvelle fonctionnalité complète (page + API + UI)
→ `Sujets.md` ⭐

### Dolibarr (remises, factures, produits, tiers, commandes, paiements, stocks)
→ `Dolibarr-fonctions.md` 🔌

### Formulaire
→ `React-form.md` ou `React-cond.md`

### Appel API / fetch
→ `React-api.md`

### Navigation entre pages
→ `React-router.md`

### Affichage conditionnel
→ `JS-conditions.md`

### Hook avancé
→ `React-hooks.md`

### Composant réutilisable
→ `React-composants.md`

### Style / CSS
→ `Tailwind-daisy.md`

### Manipulation de données (tri, filtre, dates)
→ `JS-utils.md`

---

## ➕ Ajouter un nouveau fichier

**Convention de nommage :**
```
React-[sujet].md   → spécifique à React
JS-[sujet].md      → JavaScript pur
Tailwind-[sujet].md → CSS / UI
[domaine]-[sujet].md → autre (ex: Node-express.md)
```

**Structure minimale d'un fichier :**
```markdown
# Titre du concept

Description courte (optionnelle)
```javascript
// code ici
```

---

# Deuxième concept

```javascript
// autre exemple
```
```

---

## 💡 Sujets à ajouter prochainement

- [ ] `React-state-global.md` → Zustand / Redux Toolkit
- [ ] `React-perf.md` → React.memo, lazy, Suspense
- [ ] `JS-async.md` → Promise, async/await, Promise.all
- [ ] `React-test.md` → Vitest, Testing Library
- [ ] `Node-express.md` → Routes Express, middleware, controllers
- [ ] `SQL-queries.md` → SELECT, JOIN, GROUP BY en MySQL/PostgreSQL
