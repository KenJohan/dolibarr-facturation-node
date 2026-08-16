# localStorage – Sauvegarder / Lire / Supprimer

```javascript
// Sauvegarder
localStorage.setItem('token', 'mon-token-jwt');
localStorage.setItem('user', JSON.stringify({ id: 1, name: 'Alice' }));

// Lire
const token = localStorage.getItem('token');
const user  = JSON.parse(localStorage.getItem('user'));

// Supprimer
localStorage.removeItem('token');

// Tout vider
localStorage.clear();
```

---

# localStorage avec useState

```javascript
import { useState } from 'react';

function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : initialValue;
  });

  const setStoredValue = (newValue) => {
    setValue(newValue);
    localStorage.setItem(key, JSON.stringify(newValue));
  };

  return [value, setStoredValue];
}

// Utilisation
function App() {
  const [theme, setTheme] = useLocalStorage('theme', 'dark');

  return (
    <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
      Theme: {theme}
    </button>
  );
}
```

---

# Dates – Formatage

```javascript
const date = new Date();

// Basique
date.toLocaleDateString('fr-FR');
// → "27/07/2025"

// Avec heure
date.toLocaleString('fr-FR');
// → "27/07/2025, 14:30:00"

// Format personnalisé
date.toLocaleDateString('fr-FR', {
  day:   '2-digit',
  month: 'long',
  year:  'numeric',
});
// → "27 juillet 2025"

// Depuis une chaîne API
const apiDate = '2025-07-27T14:30:00.000Z';
const d = new Date(apiDate);
d.toLocaleDateString('fr-FR'); // → "27/07/2025"
```

---

# Dates – Calculs

```javascript
const now       = new Date();
const yesterday = new Date(now - 86400000);           // -1 jour en ms
const nextWeek  = new Date(now.getTime() + 7 * 86400000);

// Différence en jours
const diff = Math.floor((date2 - date1) / 86400000);

// Ajouter des mois
const d = new Date();
d.setMonth(d.getMonth() + 3); // +3 mois
```

---

# Montant – Formatage monnaie

```javascript
// Formatter en euros
const fmt = (amount) =>
  new Intl.NumberFormat('fr-FR', {
    style:    'currency',
    currency: 'EUR',
  }).format(amount);

fmt(1250.5);   // → "1 250,50 €"
fmt(0);        // → "0,00 €"

// Sans symbole
const fmtNum = (n) =>
  new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2 }).format(n);

fmtNum(1250.5); // → "1 250,50"
```

---

# String – Méthodes utiles

```javascript
const str = '  Bonjour Monde  ';

str.trim();            // "Bonjour Monde"
str.toLowerCase();     // "  bonjour monde  "
str.toUpperCase();     // "  BONJOUR MONDE  "
str.includes('Monde'); // true
str.startsWith('  B'); // true
str.replace('Monde', 'React'); // "  Bonjour React  "
str.split(' ');        // ["", "", "Bonjour", "Monde", "", ""]
str.slice(2, 9);       // "Bonjour"

// Template literal
const name = 'Alice';
const msg = `Bonjour ${name} !`; // "Bonjour Alice !"
```

---

# Tableau – Méthodes utiles

```javascript
const arr = [3, 1, 4, 1, 5, 9];

// Tri
arr.sort((a, b) => a - b);     // [1, 1, 3, 4, 5, 9] croissant
arr.sort((a, b) => b - a);     // [9, 5, 4, 3, 1, 1] décroissant

// Tri par propriété d'objet
users.sort((a, b) => a.name.localeCompare(b.name)); // alphabétique

// Supprimer doublons
const unique = [...new Set(arr)]; // [3, 1, 4, 5, 9]

// Aplatir tableau
const nested = [[1, 2], [3, 4]];
nested.flat(); // [1, 2, 3, 4]

// Somme
const total = arr.reduce((acc, n) => acc + n, 0);

// Vérifier présence
arr.some(n => n > 8);   // true (au moins un)
arr.every(n => n > 0);  // true (tous)
arr.includes(5);         // true
```

---

# Objet – Méthodes utiles

```javascript
const user = { id: 1, name: 'Alice', age: 25 };

// Clés / Valeurs / Paires
Object.keys(user);    // ["id", "name", "age"]
Object.values(user);  // [1, "Alice", 25]
Object.entries(user); // [["id", 1], ["name", "Alice"], ["age", 25]]

// Copie superficielle
const copy = { ...user, age: 30 }; // modifie age dans la copie

// Fusionner deux objets
const merged = { ...obj1, ...obj2 }; // obj2 écrase obj1

// Vérifier clé
'name' in user; // true

// Supprimer clé (immutable)
const { age, ...withoutAge } = user;
```
