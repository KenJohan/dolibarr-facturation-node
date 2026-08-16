# if / else

```javascript
const age = 18;

if (age >= 18) {
  console.log('Majeur');
} else if (age >= 13) {
  console.log('Adolescent');
} else {
  console.log('Enfant');
}
```

---

# Ternaire

```javascript
// condition ? siVrai : siFaux
const label = isLoggedIn ? 'Déconnexion' : 'Connexion';

// Dans JSX
<button>{isAdmin ? 'Panneau admin' : 'Accueil'}</button>

// Court-circuit (affiche seulement si vrai)
{isAuth && <Dashboard />}

// Ternaire imbriqué (à éviter si trop complexe)
const msg = status === 'success' ? 'OK' : status === 'error' ? 'Erreur' : 'En attente';
```

---

# switch / case

```javascript
const status = 'pending';

switch (status) {
  case 'success':
    console.log('Réussi');
    break;
  case 'error':
    console.log('Erreur');
    break;
  case 'pending':
    console.log('En attente');
    break;
  default:
    console.log('Inconnu');
}

// Retourner depuis un switch (dans une fonction)
function getLabel(status) {
  switch (status) {
    case 'success': return '✅ Succès';
    case 'error':   return '❌ Erreur';
    case 'pending': return '⏳ En attente';
    default:        return status;
  }
}
```

---

# Rendu conditionnel JSX

```javascript
function Component({ status, user, isLoading }) {
  // 1. Early return (chargement)
  if (isLoading) return <p>Chargement...</p>;

  // 2. Early return (pas d'utilisateur)
  if (!user) return <p>Non connecté</p>;

  // 3. Rendu conditionnel inline
  return (
    <div>
      {/* Afficher si condition */}
      {user.isAdmin && <AdminPanel />}

      {/* Ternaire */}
      {status === 'active'
        ? <span className="badge badge-success">Actif</span>
        : <span className="badge badge-error">Inactif</span>
      }

      {/* Valeur par défaut avec || */}
      <p>{user.bio || 'Aucune biographie'}</p>

      {/* Valeur nulle-safe avec ?? */}
      <p>{user.count ?? 0}</p>
    </div>
  );
}
```

---

# Opérateurs logiques

```javascript
// || (OR) – utilise la valeur de droite si gauche est falsy
const name  = user.name || 'Anonyme';
const count = data.total || 0;

// ?? (Nullish coalescing) – seulement si null ou undefined
const price = product.price ?? 'Prix non défini';
// 0 restera 0 (contrairement à ||)

// && (AND) – retourne la droite si gauche est truthy
const result = isAuth && fetchData();

// ?. (Optional chaining) – évite les erreurs si null
const city = user?.address?.city;         // undefined si absent
const first = users?.[0]?.name;           // sécurisé sur tableau
await user?.save?.();                      // sécurisé sur méthode
```

---

# Conditions dans les objets / tableaux

```javascript
// Objet conditionnel
const config = {
  name: 'Alice',
  ...(isAdmin && { role: 'admin', permissions: ['read', 'write'] }),
};

// Tableau conditionnel
const tabs = [
  'Accueil',
  'Profil',
  ...(isAdmin ? ['Admin', 'Logs'] : []),
];

// className conditionnel
<div className={`btn ${isActive ? 'btn-primary' : 'btn-ghost'} ${disabled ? 'opacity-50' : ''}`}>
  Bouton
</div>
```
