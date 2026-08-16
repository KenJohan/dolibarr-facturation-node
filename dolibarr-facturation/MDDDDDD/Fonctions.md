# FONCTIONS – Bibliothèque de fonctions utiles

> Chaque sujet = **une fonction prête à copier** + comment l'utiliser.
> Organisé par thème. Copie la fonction dans ton fichier ou dans `src/back/utils/`.

---

## 🗂️ TABLE

| # | Fonction | Thème |
|---|---|---|
| 1 | [formatMontant](#-1--formatmontant) | Formatage |
| 2 | [formatDate](#-2--formatdate) | Formatage |
| 3 | [formatDateHeure](#-3--formatdateheure) | Formatage |
| 4 | [timestampToDate](#-4--timestamptodate) | Formatage |
| 5 | [truncateText](#-5--truncatetext) | Formatage |
| 6 | [capitalize](#-6--capitalize) | Formatage |
| 7 | [calcTotal](#-7--calctotal) | Calcul |
| 8 | [calcPourcentage](#-8--calcpourcentage) | Calcul |
| 9 | [calcRemise](#-9--calcremise) | Calcul |
| 10 | [groupBy](#-10--groupby) | Tableau |
| 11 | [sortBy](#-11--sortby) | Tableau |
| 12 | [uniqueBy](#-12--uniqueby) | Tableau |
| 13 | [chunkArray](#-13--chunkarray) | Tableau |
| 14 | [flattenArray](#-14--flattenarray) | Tableau |
| 15 | [deepClone](#-15--deepclone) | Objet |
| 16 | [omitKeys](#-16--omitkeys) | Objet |
| 17 | [pickKeys](#-17--pickkeys) | Objet |
| 18 | [debounce](#-18--debounce) | Performance |
| 19 | [throttle](#-19--throttle) | Performance |
| 20 | [sleep](#-20--sleep) | Async |
| 21 | [retry](#-21--retry) | Async |
| 22 | [validateEmail](#-22--validateemail) | Validation |
| 23 | [validatePhone](#-23--validatephone) | Validation |
| 24 | [isEmptyObject](#-24--isemptyobject) | Validation |
| 25 | [generateRef](#-25--generateref) | Génération |

---

---

## 📌 1 – formatMontant

Formate un nombre en montant lisible avec devise.

```javascript
// Avec devise Ariary
const formatMontant = (n) =>
  new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n || 0) + ' Ar';

// Avec euro
const formatEuro = (n) =>
  new Intl.NumberFormat('fr-FR', {
    style:    'currency',
    currency: 'EUR',
  }).format(n || 0);

// Sans décimales
const formatMontantEntier = (n) =>
  new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(n || 0) + ' Ar';
```

**Utilisation**
```javascript
formatMontant(1250.5)      // → "1 250,50 Ar"
formatMontant(0)           // → "0,00 Ar"
formatMontant(null)        // → "0,00 Ar"
formatEuro(99.9)           // → "99,90 €"
formatMontantEntier(1500)  // → "1 500 Ar"
```

---

## 📌 2 – formatDate

Formate une date en français lisible.

```javascript
const formatDate = (raw) => {
  if (!raw) return '—';

  // Accepte timestamp Unix (secondes), timestamp ms, ou string YYYY-MM-DD
  let date;
  if (typeof raw === 'number') {
    date = raw > 1e10
      ? new Date(raw)           // millisecondes
      : new Date(raw * 1000);   // secondes (Dolibarr)
  } else {
    date = new Date(raw);
  }

  if (isNaN(date)) return '—';

  return date.toLocaleDateString('fr-FR', {
    day:   '2-digit',
    month: '2-digit',
    year:  'numeric',
  });
};
```

**Utilisation**
```javascript
formatDate('2025-07-27')       // → "27/07/2025"
formatDate(1722038400)         // → timestamp Unix Dolibarr → date FR
formatDate(null)               // → "—"
formatDate('invalid')          // → "—"
```

---

## 📌 3 – formatDateHeure

Formate date + heure ensemble.

```javascript
const formatDateHeure = (raw) => {
  if (!raw) return '—';

  const date = typeof raw === 'number'
    ? new Date(raw > 1e10 ? raw : raw * 1000)
    : new Date(raw);

  if (isNaN(date)) return '—';

  return date.toLocaleString('fr-FR', {
    day:    '2-digit',
    month:  '2-digit',
    year:   'numeric',
    hour:   '2-digit',
    minute: '2-digit',
  });
};
```

**Utilisation**
```javascript
formatDateHeure('2025-07-27T14:30:00') // → "27/07/2025, 14:30"
formatDateHeure(1722038400)            // → "27/07/2025, 11:00"
```

---

## 📌 4 – timestampToDate

Convertit un timestamp Dolibarr (secondes) en objet Date ou string.

```javascript
const timestampToDate = (ts, format = 'date') => {
  if (!ts) return null;
  const date = new Date(Number(ts) * 1000);

  if (format === 'iso')    return date.toISOString().slice(0, 10); // YYYY-MM-DD
  if (format === 'month')  return date.toISOString().slice(0, 7);  // YYYY-MM
  if (format === 'object') return date;

  return date.toLocaleDateString('fr-FR'); // par défaut : DD/MM/YYYY
};
```

**Utilisation**
```javascript
timestampToDate(1722038400)           // → "27/07/2025"
timestampToDate(1722038400, 'iso')    // → "2025-07-27"
timestampToDate(1722038400, 'month')  // → "2025-07"
timestampToDate(1722038400, 'object') // → Date object
```

---

## 📌 5 – truncateText

Coupe un texte long avec "..." à la fin.

```javascript
const truncateText = (text, maxLength = 50) => {
  if (!text) return '';
  const str = String(text);
  return str.length > maxLength
    ? str.slice(0, maxLength).trimEnd() + '...'
    : str;
};
```

**Utilisation**
```javascript
truncateText('Bonjour monde', 5)          // → "Bonjo..."
truncateText('Court', 50)                  // → "Court"
truncateText(null)                         // → ""
truncateText('Un très long titre de page', 15) // → "Un très long ti..."

// Dans JSX
<td title={item.label}>{truncateText(item.label, 30)}</td>
```

---

## 📌 6 – capitalize

Met en majuscule la première lettre (ou chaque mot).

```javascript
// Première lettre seulement
const capitalize = (str) => {
  if (!str) return '';
  const s = String(str).toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

// Chaque mot (Title Case)
const titleCase = (str) => {
  if (!str) return '';
  return String(str)
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

// Nom complet formaté
const formatNom = (prenom, nom) =>
  `${capitalize(prenom)} ${String(nom).toUpperCase()}`;
```

**Utilisation**
```javascript
capitalize('bonjour monde')         // → "Bonjour monde"
titleCase('jean DUPONT de paris')   // → "Jean Dupont De Paris"
formatNom('jean', 'dupont')        // → "Jean DUPONT"
```

---

## 📌 7 – calcTotal

Calcule le total d'un tableau d'objets sur une clé donnée.

```javascript
const calcTotal = (array, key) => {
  if (!Array.isArray(array)) return 0;
  return array.reduce((acc, item) => acc + Number(item[key] || 0), 0);
};

// Avec arrondi
const calcTotalArrondi = (array, key, decimals = 2) =>
  Math.round(calcTotal(array, key) * 10 ** decimals) / 10 ** decimals;
```

**Utilisation**
```javascript
const factures = [
  { id: 1, total: 100.5 },
  { id: 2, total: 200.75 },
  { id: 3, total: 50 },
];

calcTotal(factures, 'total')           // → 351.25
calcTotalArrondi(factures, 'total')    // → 351.25

// Dans le composant
const totalFacture = calcTotal(data, 'total_ttc');
const totalPaye    = calcTotal(data, 'paid');
```

---

## 📌 8 – calcPourcentage

Calcule un pourcentage entre deux valeurs.

```javascript
const calcPourcentage = (valeur, total, decimals = 1) => {
  if (!total || total === 0) return 0;
  const pct = (valeur / total) * 100;
  return Math.round(pct * 10 ** decimals) / 10 ** decimals;
};

// Affichage avec signe
const formatPct = (valeur, total) =>
  `${calcPourcentage(valeur, total)}%`;
```

**Utilisation**
```javascript
calcPourcentage(30, 100)        // → 30
calcPourcentage(1, 3)           // → 33.3
calcPourcentage(0, 0)           // → 0  (évite division par zéro)

formatPct(paid, total)          // → "67.5%"

// Dans JSX
<progress
  className="progress progress-success w-full"
  value={calcPourcentage(paid, total)}
  max="100"
/>
```

---

## 📌 9 – calcRemise

Calcule le prix après remise.

```javascript
// Remise en pourcentage
const appliquerRemise = (prix, remisePct) => {
  if (!prix) return 0;
  const r = Number(remisePct) || 0;
  return prix * (1 - r / 100);
};

// Montant de la remise
const montantRemise = (prix, remisePct) =>
  prix - appliquerRemise(prix, remisePct);

// Remise palier (ex: règles de remise)
const calcRemisePalier = (total, rules = []) => {
  // rules = [{ min: 0, max: 500, pct: 0 }, { min: 500, max: 1000, pct: 5 }, ...]
  const rule = rules.find(r => total >= r.min && total < r.max);
  return rule ? rule.pct : 0;
};
```

**Utilisation**
```javascript
appliquerRemise(1000, 10)    // → 900
appliquerRemise(500, 5)      // → 475
montantRemise(1000, 10)      // → 100

const remisePct = calcRemisePalier(750, [
  { min: 0,    max: 500,  pct: 0 },
  { min: 500,  max: 1000, pct: 5 },
  { min: 1000, max: Infinity, pct: 10 },
]);
// remisePct = 5
```

---

## 📌 10 – groupBy

Regroupe un tableau d'objets par valeur d'une clé.

```javascript
const groupBy = (array, key) => {
  if (!Array.isArray(array)) return {};
  return array.reduce((groups, item) => {
    const group = String(item[key] ?? 'autres');
    if (!groups[group]) groups[group] = [];
    groups[group].push(item);
    return groups;
  }, {});
};
```

**Utilisation**
```javascript
const factures = [
  { id: 1, status: 'paid',    total: 100 },
  { id: 2, status: 'pending', total: 200 },
  { id: 3, status: 'paid',    total: 50  },
];

const parStatut = groupBy(factures, 'status');
// → {
//     paid:    [{ id:1 }, { id:3 }],
//     pending: [{ id:2 }]
//   }

const parMois = groupBy(invoices, 'month');
// → { '2025-07': [...], '2025-06': [...] }

// Compter par groupe
Object.entries(parStatut).map(([key, items]) => ({
  label: key,
  count: items.length,
  total: calcTotal(items, 'total'),
}));
```

---

## 📌 11 – sortBy

Tri générique d'un tableau par clé et direction.

```javascript
const sortBy = (array, key, direction = 'asc') => {
  if (!Array.isArray(array)) return [];
  return [...array].sort((a, b) => {
    const valA = a[key] ?? '';
    const valB = b[key] ?? '';

    let result;
    if (typeof valA === 'number' && typeof valB === 'number') {
      result = valA - valB;
    } else {
      result = String(valA).localeCompare(String(valB), 'fr');
    }

    return direction === 'desc' ? -result : result;
  });
};
```

**Utilisation**
```javascript
sortBy(factures, 'total', 'desc')    // plus grand en premier
sortBy(factures, 'date',  'asc')     // plus ancien en premier
sortBy(users,    'name',  'asc')     // alphabétique
sortBy(products, 'label', 'desc')    // Z → A
```

---

## 📌 12 – uniqueBy

Supprime les doublons d'un tableau d'objets par clé.

```javascript
const uniqueBy = (array, key) => {
  if (!Array.isArray(array)) return [];
  const seen = new Set();
  return array.filter(item => {
    const val = item[key];
    if (seen.has(val)) return false;
    seen.add(val);
    return true;
  });
};

// Tableau de valeurs simples
const unique = (array) => [...new Set(array)];
```

**Utilisation**
```javascript
const produits = [
  { id: 1, ref: 'P001', label: 'Produit A' },
  { id: 2, ref: 'P001', label: 'Produit A doublon' },
  { id: 3, ref: 'P002', label: 'Produit B' },
];

uniqueBy(produits, 'ref');
// → [{ id:1, ref:'P001' }, { id:3, ref:'P002' }]

unique([1, 2, 2, 3, 3, 3]); // → [1, 2, 3]
unique(['a', 'b', 'a', 'c']); // → ['a', 'b', 'c']
```

---

## 📌 13 – chunkArray

Découpe un tableau en sous-tableaux de taille fixe.

```javascript
const chunkArray = (array, size) => {
  if (!Array.isArray(array) || size < 1) return [];
  const chunks = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
};
```

**Utilisation**
```javascript
chunkArray([1, 2, 3, 4, 5, 6, 7], 3)
// → [[1,2,3], [4,5,6], [7]]

// Afficher des produits en grille de 4
const rows = chunkArray(products, 4);

// Pagination manuelle
const pages = chunkArray(data, 10);
const currentPageData = pages[currentPage - 1] || [];
```

---

## 📌 14 – flattenArray

Aplatit un tableau imbriqué (une ou plusieurs niveaux).

```javascript
// Un niveau (natif)
const flat1 = (array) => array.flat();

// Profondeur infinie
const flatDeep = (array) => array.flat(Infinity);

// Extraire toutes les lignes de factures
const flattenLines = (invoices) =>
  invoices.flatMap(inv =>
    (inv.lines || []).map(line => ({
      ...line,
      invoice_ref:  inv.ref,
      invoice_date: inv.date,
    }))
  );
```

**Utilisation**
```javascript
[[1, 2], [3, 4], [5]].flat()   // → [1, 2, 3, 4, 5]
[[1, [2, 3]], [4]].flat(Infinity) // → [1, 2, 3, 4]

// Toutes les lignes de toutes les factures
const allLines = flattenLines(invoices);
// → [{ product_ref, qty, ..., invoice_ref, invoice_date }, ...]
```

---

## 📌 15 – deepClone

Copie profonde d'un objet (sans référence partagée).

```javascript
// Méthode simple (pas de fonctions ni Date complexes)
const deepClone = (obj) => JSON.parse(JSON.stringify(obj));

// Méthode moderne (navigateurs récents)
const deepCloneModern = (obj) => structuredClone(obj);

// Clone + modification d'une clé imbriquée
const updateNested = (obj, path, value) => {
  const clone = deepClone(obj);
  const keys  = path.split('.');
  let ref = clone;
  keys.slice(0, -1).forEach(k => { ref = ref[k]; });
  ref[keys[keys.length - 1]] = value;
  return clone;
};
```

**Utilisation**
```javascript
const original = { a: 1, b: { c: 2 } };
const copie    = deepClone(original);
copie.b.c = 99;
console.log(original.b.c); // → 2  (non modifié)

// Modifier un formulaire imbriqué sans muter le state
const newForm = updateNested(form, 'address.city', 'Paris');
```

---

## 📌 16 – omitKeys

Crée un nouvel objet sans certaines clés.

```javascript
const omitKeys = (obj, keys = []) => {
  if (!obj || typeof obj !== 'object') return {};
  return Object.fromEntries(
    Object.entries(obj).filter(([k]) => !keys.includes(k))
  );
};
```

**Utilisation**
```javascript
const user = { id: 1, name: 'Alice', password: 'secret', token: 'abc' };

omitKeys(user, ['password', 'token']);
// → { id: 1, name: 'Alice' }

// Avant d'envoyer à l'API (supprimer les champs inutiles)
const payload = omitKeys(formData, ['createdAt', 'updatedAt', '__v']);
await api.post('/users', payload);
```

---

## 📌 17 – pickKeys

Crée un nouvel objet avec seulement certaines clés.

```javascript
const pickKeys = (obj, keys = []) => {
  if (!obj || typeof obj !== 'object') return {};
  return Object.fromEntries(
    Object.entries(obj).filter(([k]) => keys.includes(k))
  );
};
```

**Utilisation**
```javascript
const facture = {
  id: 1, ref: 'FA001', total: 500, paid: 300,
  lines: [...], thirdparty: {...}, internal_notes: '...'
};

pickKeys(facture, ['id', 'ref', 'total', 'paid']);
// → { id: 1, ref: 'FA001', total: 500, paid: 300 }

// Pour l'export CSV : ne garder que les colonnes voulues
const row = pickKeys(item, ['ref', 'label', 'total', 'status', 'date']);
```

---

## 📌 18 – debounce

Retarde l'exécution d'une fonction (utile pour la recherche).

```javascript
const debounce = (fn, delay = 300) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
};
```

**Utilisation dans React**
```javascript
import { useState, useCallback } from 'react';

const [search, setSearch]   = useState('');
const [results, setResults] = useState([]);

// Recherche API avec debounce (ne s'exécute que 500ms après arrêt de frappe)
const searchAPI = useCallback(
  debounce(async (term) => {
    if (!term) return;
    const data = await get(`/products?sqlfilters=label like '%${term}%'`);
    setResults(data);
  }, 500),
  []
);

const handleChange = (e) => {
  setSearch(e.target.value);
  searchAPI(e.target.value);
};
```

---

## 📌 19 – throttle

Limite l'exécution d'une fonction à une fois par intervalle.

```javascript
const throttle = (fn, interval = 300) => {
  let lastCall = 0;
  return (...args) => {
    const now = Date.now();
    if (now - lastCall >= interval) {
      lastCall = now;
      fn(...args);
    }
  };
};
```

**Utilisation**
```javascript
// Scroll infini : ne charger que toutes les 500ms
const handleScroll = throttle(() => {
  const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
  if (scrollTop + clientHeight >= scrollHeight - 100) {
    loadMore(); // charger la page suivante
  }
}, 500);

useEffect(() => {
  window.addEventListener('scroll', handleScroll);
  return () => window.removeEventListener('scroll', handleScroll);
}, []);
```

---

## 📌 20 – sleep

Pause asynchrone entre deux opérations.

```javascript
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
```

**Utilisation**
```javascript
// Attendre 1 seconde entre des appels API (rate limiting)
for (const invoice of invoices) {
  await processInvoice(invoice);
  await sleep(200); // pause 200ms
}

// Afficher un message de succès pendant 2s puis rediriger
await showToast('Commande créée !');
await sleep(2000);
navigate('/front/invoices');

// Simuler un chargement en dev
setLoading(true);
await sleep(1000); // simuler délai réseau
setLoading(false);
```

---

## 📌 21 – retry

Relance une fonction en cas d'échec (N tentatives).

```javascript
const retry = async (fn, attempts = 3, delay = 1000) => {
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      const isLast = i === attempts - 1;
      if (isLast) throw err;
      console.warn(`Tentative ${i + 1}/${attempts} échouée. Retry dans ${delay}ms...`);
      await sleep(delay);
    }
  }
};

// sleep est requis (voir #20)
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
```

**Utilisation**
```javascript
// Réessayer un appel API instable jusqu'à 3 fois
const data = await retry(
  () => get('/invoices'),
  3,    // tentatives
  1500  // délai entre chaque
);

// Dans loadData()
async function loadData() {
  try {
    const result = await retry(() => monService.getAll(), 3, 500);
    setData(result);
  } catch (err) {
    setError('Impossible de charger les données après 3 tentatives.');
  }
}
```

---

## 📌 22 – validateEmail

Vérifie qu'un email est valide.

```javascript
const validateEmail = (email) => {
  if (!email) return false;
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(String(email).trim());
};

// Avec message d'erreur
const emailError = (email) => {
  if (!email)                return 'Email requis';
  if (!validateEmail(email)) return 'Email invalide';
  return null;
};
```

**Utilisation**
```javascript
validateEmail('test@mail.com')   // → true
validateEmail('test@')           // → false
validateEmail('')                // → false

// Dans la validation d'un formulaire
const [errors, setErrors] = useState({});

const validate = (form) => {
  const errs = {};
  if (!form.name)                  errs.name  = 'Nom requis';
  if (emailError(form.email))      errs.email = emailError(form.email);
  return errs;
};

const handleSubmit = (e) => {
  e.preventDefault();
  const errs = validate(form);
  if (Object.keys(errs).length > 0) { setErrors(errs); return; }
  // soumettre...
};
```

---

## 📌 23 – validatePhone

Vérifie qu'un numéro de téléphone est valide.

```javascript
// International basique
const validatePhone = (phone) => {
  if (!phone) return false;
  const cleaned = String(phone).replace(/[\s\-().+]/g, '');
  return /^\d{8,15}$/.test(cleaned);
};

// Format Madagascar (exemple)
const validatePhoneMG = (phone) => {
  const cleaned = String(phone).replace(/\s/g, '');
  return /^(\+261|0)(32|33|34|38)\d{7}$/.test(cleaned);
};

// Nettoyer pour envoi API
const cleanPhone = (phone) =>
  String(phone).replace(/[\s\-().]/g, '');
```

**Utilisation**
```javascript
validatePhone('0612345678')    // → true
validatePhone('06 12 34')      // → false (trop court)
validatePhoneMG('034 12 345 67') // → true

cleanPhone('06 12 34 56 78')   // → "0612345678"
```

---

## 📌 24 – isEmptyObject

Vérifie si une valeur est vide (null, undefined, '', [], {}).

```javascript
const isEmpty = (value) => {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string')  return value.trim() === '';
  if (Array.isArray(value))       return value.length === 0;
  if (typeof value === 'object')  return Object.keys(value).length === 0;
  return false;
};

// Vérifier plusieurs champs d'un formulaire
const hasEmptyFields = (obj, requiredKeys = []) =>
  requiredKeys.some(key => isEmpty(obj[key]));
```

**Utilisation**
```javascript
isEmpty(null)        // → true
isEmpty('')          // → true
isEmpty('  ')        // → true
isEmpty([])          // → true
isEmpty({})          // → true
isEmpty('bonjour')   // → false
isEmpty([1, 2])      // → false

hasEmptyFields(form, ['name', 'email', 'phone'])
// → true si au moins un des 3 champs est vide

// Dans submit
if (hasEmptyFields(form, ['name', 'email'])) {
  showToast('Veuillez remplir tous les champs.', 'error');
  return;
}
```

---

## 📌 25 – generateRef

Génère une référence unique ou un ID temporaire.

```javascript
// ID aléatoire simple
const generateId = () =>
  Math.random().toString(36).slice(2, 11).toUpperCase();

// Référence formatée avec préfixe + date
const generateRef = (prefix = 'REF') => {
  const now    = new Date();
  const date   = now.toISOString().slice(0, 10).replace(/-/g, '');
  const random = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${date}-${random}`;
};

// Référence séquentielle depuis une liste
const nextRef = (existing = [], prefix = 'FAC') => {
  const nums = existing
    .map(r => parseInt(r.replace(/\D/g, ''), 10))
    .filter(n => !isNaN(n));
  const max = nums.length > 0 ? Math.max(...nums) : 0;
  return `${prefix}${String(max + 1).padStart(4, '0')}`;
};
```

**Utilisation**
```javascript
generateId()                      // → "A3KF9XZ12"
generateRef('FA')                 // → "FA-20250727-XZ4K"
generateRef('CMD')                // → "CMD-20250727-AB12"

nextRef(['FAC0001', 'FAC0003'], 'FAC')  // → "FAC0004"

// Clé temporaire pour React (listes sans ID)
const newItem = { tempId: generateId(), label: '', qty: 1 };
setItems(prev => [...prev, newItem]);
```
