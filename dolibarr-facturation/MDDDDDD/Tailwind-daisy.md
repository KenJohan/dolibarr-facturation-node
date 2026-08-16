# Tailwind – Classes de base

```jsx
{/* Texte */}
<p className="text-sm text-gray-500 font-bold uppercase tracking-wide">Texte</p>

{/* Fond & Couleur */}
<div className="bg-blue-500 text-white p-4 rounded-lg shadow-md">Carte</div>

{/* Flexbox */}
<div className="flex items-center justify-between gap-4">
  <span>Gauche</span>
  <span>Droite</span>
</div>

{/* Grid */}
<div className="grid grid-cols-3 gap-6">
  <div>Col 1</div>
  <div>Col 2</div>
  <div>Col 3</div>
</div>

{/* Responsive */}
<div className="w-full md:w-1/2 lg:w-1/3">Colonne responsive</div>
```

---

# DaisyUI – Composants prêts

```jsx
{/* Boutons */}
<button className="btn btn-primary">Primaire</button>
<button className="btn btn-secondary btn-sm">Secondaire petit</button>
<button className="btn btn-error btn-outline">Danger outline</button>
<button className="btn btn-ghost loading">Chargement...</button>

{/* Badge */}
<span className="badge badge-success">Actif</span>
<span className="badge badge-error">Erreur</span>
<span className="badge badge-warning badge-lg">Attention</span>

{/* Input */}
<input type="text" className="input input-bordered w-full" placeholder="Saisir..." />
<input type="text" className="input input-error"   placeholder="Erreur" />

{/* Select */}
<select className="select select-bordered w-full">
  <option>Option 1</option>
  <option>Option 2</option>
</select>

{/* Alert */}
<div className="alert alert-success">
  <span>Opération réussie !</span>
</div>
<div className="alert alert-error">
  <span>Une erreur s'est produite.</span>
</div>
```

---

# DaisyUI – Card

```jsx
<div className="card bg-base-200 shadow-lg border border-base-300">
  <div className="card-body">
    <h2 className="card-title">Titre de la carte</h2>
    <p className="text-sm opacity-60">Description courte ici.</p>
    <div className="card-actions justify-end mt-4">
      <button className="btn btn-primary btn-sm">Action</button>
    </div>
  </div>
</div>
```

---

# DaisyUI – Modal

```jsx
{/* Déclencheur */}
<button className="btn" onClick={() => document.getElementById('my_modal').showModal()}>
  Ouvrir Modal
</button>

{/* Modal */}
<dialog id="my_modal" className="modal">
  <div className="modal-box">
    <h3 className="font-bold text-lg">Titre</h3>
    <p className="py-4">Contenu de la modal.</p>
    <div className="modal-action">
      <form method="dialog">
        <button className="btn">Fermer</button>
      </form>
    </div>
  </div>
</dialog>
```

---

# DaisyUI – Table

```jsx
<div className="overflow-x-auto">
  <table className="table table-zebra w-full">
    <thead>
      <tr>
        <th>#</th>
        <th>Nom</th>
        <th>Email</th>
        <th>Actions</th>
      </tr>
    </thead>
    <tbody>
      {users.map((u) => (
        <tr key={u.id} className="hover">
          <td>{u.id}</td>
          <td>{u.name}</td>
          <td>{u.email}</td>
          <td>
            <button className="btn btn-xs btn-error">Supprimer</button>
          </td>
        </tr>
      ))}
    </tbody>
  </table>
</div>
```

---

# DaisyUI – Stats

```jsx
<div className="stats shadow w-full">
  <div className="stat">
    <div className="stat-title">Commandes</div>
    <div className="stat-value text-primary">1 240</div>
    <div className="stat-desc">+12% ce mois</div>
  </div>

  <div className="stat">
    <div className="stat-title">Chiffre d'affaires</div>
    <div className="stat-value text-success">24 500 €</div>
    <div className="stat-desc">+5% ce mois</div>
  </div>

  <div className="stat">
    <div className="stat-title">Clients</div>
    <div className="stat-value">320</div>
    <div className="stat-desc">+3 nouveaux</div>
  </div>
</div>
```

---

# DaisyUI – Navbar

```jsx
<div className="navbar bg-base-100 shadow">
  <div className="navbar-start">
    <a className="btn btn-ghost text-xl">Logo</a>
  </div>
  <div className="navbar-center hidden lg:flex">
    <ul className="menu menu-horizontal px-1">
      <li><a>Dashboard</a></li>
      <li><a>Commandes</a></li>
    </ul>
  </div>
  <div className="navbar-end">
    <button className="btn btn-primary btn-sm">Déconnexion</button>
  </div>
</div>
```

---

# DaisyUI – Toast / Notification

```jsx
{/* Conteneur global dans App.jsx */}
<div className="toast toast-end">
  <div className="alert alert-success">
    <span>Sauvegardé avec succès !</span>
  </div>
</div>

{/* Avec state (affichage conditionnel) */}
{showToast && (
  <div className="toast toast-end">
    <div className="alert alert-success">
      <span>{toastMessage}</span>
    </div>
  </div>
)}
```
