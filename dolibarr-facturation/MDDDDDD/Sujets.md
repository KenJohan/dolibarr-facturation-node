# SUJETS – Guide par fonctionnalité

> Pour chaque sujet : **fichiers à créer**, **fichiers à modifier**, **fonctions à écrire**, **snippet prêt**.
> Copie-colle directement dans le projet.

---

## 🗂️ TABLE DES SUJETS

| # | Sujet | Status |
|---|---|---|
| 1 | [Nouvelle page admin](#-1--nouvelle-page-admin) | modèle |
| 2 | [Nouveau service API](#-2--nouveau-service-api-dolibarr) | modèle |
| 3 | [Tableau avec filtre + recherche](#-3--tableau-avec-filtre--recherche) | modèle |
| 4 | [Export CSV](#-4--export-csv) | modèle |
| 5 | [Modal de confirmation](#-5--modal-de-confirmation) | modèle |
| 6 | [Notification Toast](#-6--notification-toast) | modèle |
| 7 | [Formulaire d'ajout / édition](#-7--formulaire-dajout--édition) | modèle |
| 8 | [Route protégée admin](#-8--route-protégée-admin) | modèle |
| 9 | [Pagination](#-9--pagination) | modèle |
| 10 | [Statistiques / KPI cards](#-10--statistiques--kpi-cards) | modèle |
| 11 | [Context global (useContext)](#-11--context-global-usecontext) | modèle |
| 12 | [Tri de tableau par colonne](#-12--tri-de-tableau-par-colonne) | modèle |
| 13 | [Chargement skeleton](#-13--chargement-skeleton) | modèle |
| 14 | [Graphique (Recharts)](#-14--graphique-recharts) | modèle |
| 15 | [Impression / Print page](#-15--impression--print-page) | modèle |
| 16 | [Recherche globale multi-champs](#-16--recherche-globale-multi-champs) | modèle |
| 17 | [Accordion / Détail dépliable](#-17--accordion--détail-dépliable) | modèle |
| 18 | [Copier dans le presse-papier](#-18--copier-dans-le-presse-papier) | modèle |
| 19 | [Mise à jour optimiste du state](#-19--mise-à-jour-optimiste-du-state) | modèle |
| 20 | [Débogage rapide](#-20--débogage-rapide) | modèle |

---

---

## 📌 1 – Nouvelle page admin

### Fichiers à créer
```
src/back/pages/MaNouvellePage.jsx
```

### Fichiers à modifier
```
src/App.jsx               → ajouter la <Route />
src/back/pages/Dashboard.jsx  → (optionnel) ajouter un lien card
```

### 1. Créer la page
```jsx
// src/back/pages/MaNouvellePage.jsx
import { useState, useEffect } from 'react';

export default function MaNouvellePage() {
  const [data, setData]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      // const result = await monService.getAll();
      // setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (loading) return (
    <div className="flex justify-center items-center h-80">
      <span className="loading loading-spinner loading-lg text-primary"></span>
    </div>
  );

  if (error) return (
    <div className="alert alert-error"><span>{error}</span></div>
  );

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-3xl font-bold">Titre de la page</h1>
      {/* contenu ici */}
    </div>
  );
}
```

### 2. Ajouter la route dans App.jsx
```jsx
// Importer en haut
import MaNouvellePage from './back/pages/MaNouvellePage';

// Dans <Route path="/admin" ...>
<Route path="ma-page" element={<MaNouvellePage />} />
// → URL : /admin/ma-page
```

### 3. Ajouter un bouton card dans Dashboard (optionnel)
```jsx
<div className="card bg-base-200 shadow-lg hover:shadow-xl transition-shadow duration-200 border border-base-300">
  <div className="card-body">
    <h2 className="card-title text-lg font-bold">Ma Page</h2>
    <p className="text-sm opacity-60 flex-1">Description courte.</p>
    <div className="card-actions mt-4">
      <button
        onClick={() => navigate('/admin/ma-page')}
        className="btn btn-primary btn-sm w-full"
      >
        Accéder
      </button>
    </div>
  </div>
</div>
```

---

---

## 📌 2 – Nouveau service API Dolibarr

### Fichiers à créer
```
src/back/services/monService.js
```

### Fichiers à modifier
```
src/back/pages/MaPage.jsx   → importer et appeler le service
```

### Fonctions à écrire
```javascript
// src/back/services/monService.js
import { get, post, put, remove } from './api';

// Récupérer tous les éléments
export const getAll = async (params = {}) => {
  return await get('/endpoint', params);
};

// Récupérer un élément par ID
export const getById = async (id) => {
  return await get(`/endpoint/${id}`);
};

// Créer
export const create = async (data) => {
  return await post('/endpoint', data);
};

// Modifier
export const update = async (id, data) => {
  return await put(`/endpoint/${id}`, data);
};

// Supprimer
export const deleteItem = async (id) => {
  return await remove(`/endpoint/${id}`);
};
```

### Utilisation dans la page
```javascript
import { getAll, create, deleteItem } from '../services/monService';

// GET
const data = await getAll({ limit: 100, sortfield: 't.rowid', sortorder: 'DESC' });

// POST
await create({ ref: 'REF001', label: 'Mon article' });

// DELETE
await deleteItem(id);
setData(prev => prev.filter(item => item.id !== id));
```

---

---

## 📌 3 – Tableau avec filtre + recherche

### Fonctions à écrire
```javascript
// Dans le composant de la page

const [search, setSearch]     = useState('');
const [filterStatus, setFilterStatus] = useState('all');

// Filtrage combiné
const filtered = data
  .filter(item => {
    const matchSearch = item.label?.toLowerCase().includes(search.toLowerCase())
      || item.ref?.toLowerCase().includes(search.toLowerCase());

    const matchStatus = filterStatus === 'all' || item.status === filterStatus;

    return matchSearch && matchStatus;
  })
  .sort((a, b) => b.id - a.id); // plus récent en premier
```

### Snippet JSX complet
```jsx
{/* Barre de recherche + filtre */}
<div className="flex flex-wrap gap-3 mb-4">
  <input
    type="text"
    placeholder="Rechercher..."
    className="input input-bordered flex-1"
    value={search}
    onChange={(e) => setSearch(e.target.value)}
  />
  <select
    className="select select-bordered"
    value={filterStatus}
    onChange={(e) => setFilterStatus(e.target.value)}
  >
    <option value="all">Tous</option>
    <option value="active">Actif</option>
    <option value="inactive">Inactif</option>
  </select>
</div>

{/* Tableau */}
<div className="overflow-x-auto rounded-box border border-base-300 bg-base-100 shadow">
  <table className="table table-zebra w-full">
    <thead>
      <tr>
        <th>Réf</th>
        <th>Label</th>
        <th>Statut</th>
        <th>Actions</th>
      </tr>
    </thead>
    <tbody>
      {filtered.length === 0 ? (
        <tr>
          <td colSpan={4} className="text-center opacity-50 py-6">
            Aucun résultat
          </td>
        </tr>
      ) : (
        filtered.map((item) => (
          <tr key={item.id} className="hover">
            <td>{item.ref}</td>
            <td>{item.label}</td>
            <td>
              <span className={`badge ${item.status === 'active' ? 'badge-success' : 'badge-error'}`}>
                {item.status}
              </span>
            </td>
            <td>
              <button
                className="btn btn-xs btn-error"
                onClick={() => handleDelete(item.id)}
              >
                Supprimer
              </button>
            </td>
          </tr>
        ))
      )}
    </tbody>
  </table>
</div>
```

---

---

## 📌 4 – Export CSV

### Fonction à écrire (copie directe)
```javascript
// Placer dans le composant ou dans utils/exportCSV.js

const exportCSV = (rows, filename = 'export.csv') => {
  if (!rows || rows.length === 0) return;

  const csv = [
    Object.keys(rows[0]).join(','),
    ...rows.map(r =>
      Object.values(r)
        .map(v => `"${String(v ?? '').replace(/"/g, '""')}"`)
        .join(',')
    ),
  ].join('\n');

  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href  = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
```

### Utilisation
```javascript
// Préparer les données à exporter
const handleExport = () => {
  const rows = data.map(item => ({
    Référence:  item.ref,
    Label:      item.label,
    Total:      item.total,
    Statut:     item.status,
    Date:       item.date,
  }));
  exportCSV(rows, 'mes-donnees.csv');
};

// Bouton déclencheur
<button className="btn btn-primary btn-sm" onClick={handleExport}>
  📥 Export CSV
</button>
```

---

---

## 📌 5 – Modal de confirmation

### Fonctions à écrire
```javascript
const [confirmId, setConfirmId] = useState(null); // stocke l'id à confirmer

const handleDeleteConfirmed = async () => {
  if (!confirmId) return;
  await deleteItem(confirmId);
  setData(prev => prev.filter(item => item.id !== confirmId));
  setConfirmId(null);
};
```

### Snippet JSX
```jsx
{/* Bouton qui ouvre le modal */}
<button
  className="btn btn-xs btn-error"
  onClick={() => {
    setConfirmId(item.id);
    document.getElementById('confirm_modal').showModal();
  }}
>
  Supprimer
</button>

{/* Modal – à placer une fois dans la page */}
<dialog id="confirm_modal" className="modal">
  <div className="modal-box">
    <h3 className="font-bold text-lg">Confirmer la suppression</h3>
    <p className="py-4">Cette action est irréversible.</p>
    <div className="modal-action">
      <form method="dialog">
        <button className="btn btn-ghost mr-2">Annuler</button>
      </form>
      <button
        className="btn btn-error"
        onClick={handleDeleteConfirmed}
      >
        Supprimer
      </button>
    </div>
  </div>
  <form method="dialog" className="modal-backdrop">
    <button>close</button>
  </form>
</dialog>
```

---

---

## 📌 6 – Notification Toast

### State + logique
```javascript
const [toast, setToast] = useState(null);
// toast = { message: 'Texte', type: 'success' | 'error' | 'warning' }

const showToast = (message, type = 'success') => {
  setToast({ message, type });
  setTimeout(() => setToast(null), 3000); // disparaît après 3s
};

// Utilisation
showToast('Sauvegardé !');
showToast('Erreur lors de la suppression.', 'error');
```

### Snippet JSX
```jsx
{/* Toast – à placer avant la fermeture de la div principale */}
{toast && (
  <div className="toast toast-end toast-bottom z-50">
    <div className={`alert alert-${toast.type} shadow-lg`}>
      <span>{toast.message}</span>
    </div>
  </div>
)}
```

---

---

## 📌 7 – Formulaire d'ajout / édition

### State + logique
```javascript
const emptyForm = { ref: '', label: '', price: '', status: 'active' };

const [form, setForm]     = useState(emptyForm);
const [editId, setEditId] = useState(null); // null = ajout, number = édition

const handleChange = (e) => {
  const { name, value } = e.target;
  setForm(prev => ({ ...prev, [name]: value }));
};

const handleEdit = (item) => {
  setForm({ ref: item.ref, label: item.label, price: item.price, status: item.status });
  setEditId(item.id);
  document.getElementById('form_modal').showModal();
};

const handleSubmit = async (e) => {
  e.preventDefault();
  if (editId) {
    await update(editId, form);
    setData(prev => prev.map(i => i.id === editId ? { ...i, ...form } : i));
  } else {
    const created = await create(form);
    setData(prev => [created, ...prev]);
  }
  setForm(emptyForm);
  setEditId(null);
  document.getElementById('form_modal').close();
  showToast(editId ? 'Modifié !' : 'Ajouté !');
};
```

### Snippet JSX
```jsx
{/* Bouton ouvrir modal */}
<button
  className="btn btn-primary btn-sm"
  onClick={() => {
    setForm(emptyForm);
    setEditId(null);
    document.getElementById('form_modal').showModal();
  }}
>
  + Ajouter
</button>

{/* Modal formulaire */}
<dialog id="form_modal" className="modal">
  <div className="modal-box">
    <h3 className="font-bold text-lg mb-4">
      {editId ? 'Modifier' : 'Ajouter'}
    </h3>
    <form onSubmit={handleSubmit} className="space-y-3">
      <input
        name="ref"
        className="input input-bordered w-full"
        placeholder="Référence"
        value={form.ref}
        onChange={handleChange}
        required
      />
      <input
        name="label"
        className="input input-bordered w-full"
        placeholder="Label"
        value={form.label}
        onChange={handleChange}
        required
      />
      <input
        name="price"
        type="number"
        className="input input-bordered w-full"
        placeholder="Prix"
        value={form.price}
        onChange={handleChange}
      />
      <select
        name="status"
        className="select select-bordered w-full"
        value={form.status}
        onChange={handleChange}
      >
        <option value="active">Actif</option>
        <option value="inactive">Inactif</option>
      </select>
      <div className="modal-action mt-2">
        <form method="dialog">
          <button type="button" className="btn btn-ghost mr-2">Annuler</button>
        </form>
        <button type="submit" className="btn btn-primary">
          {editId ? 'Enregistrer' : 'Ajouter'}
        </button>
      </div>
    </form>
  </div>
  <form method="dialog" className="modal-backdrop">
    <button>close</button>
  </form>
</dialog>
```

---

---

## 📌 8 – Route protégée admin

### Fichiers à modifier
```
src/App.jsx   → entourer la route avec <ProtectedRoute>
```

### Vérifier / utiliser ProtectedRoute existant
```jsx
// src/back/components/ProtectedRoute.jsx (déjà dans le projet)
// Entourer la route dans App.jsx :

<Route
  path="/admin/ma-page"
  element={
    <ProtectedRoute>
      <MaNouvellePage />
    </ProtectedRoute>
  }
/>

// Ou dans le layout imbriqué (déjà appliqué globalement) :
<Route path="/admin" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
  <Route path="ma-page" element={<MaNouvellePage />} />
</Route>
```

---

---

## 📌 9 – Pagination

### Fonctions à écrire
```javascript
const ITEMS_PER_PAGE = 10;

const [currentPage, setCurrentPage] = useState(1);

// Calculer les items à afficher
const totalPages   = Math.ceil(filtered.length / ITEMS_PER_PAGE);
const paginated    = filtered.slice(
  (currentPage - 1) * ITEMS_PER_PAGE,
  currentPage * ITEMS_PER_PAGE
);

// Réinitialiser page quand filtre change
useEffect(() => { setCurrentPage(1); }, [search, filterStatus]);
```

### Snippet JSX
```jsx
{/* Utiliser `paginated` à la place de `filtered` dans le tableau */}

{/* Contrôles pagination */}
{totalPages > 1 && (
  <div className="flex justify-center items-center gap-2 mt-4">
    <button
      className="btn btn-sm btn-ghost"
      disabled={currentPage === 1}
      onClick={() => setCurrentPage(p => p - 1)}
    >
      ←
    </button>

    {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
      <button
        key={page}
        className={`btn btn-sm ${currentPage === page ? 'btn-primary' : 'btn-ghost'}`}
        onClick={() => setCurrentPage(page)}
      >
        {page}
      </button>
    ))}

    <button
      className="btn btn-sm btn-ghost"
      disabled={currentPage === totalPages}
      onClick={() => setCurrentPage(p => p + 1)}
    >
      →
    </button>
  </div>
)}

<p className="text-center text-sm opacity-50 mt-1">
  Page {currentPage} / {totalPages} — {filtered.length} résultats
</p>
```

---

---

## 📌 10 – Statistiques / KPI cards

### Fonctions à écrire
```javascript
// Formater montant (déjà dans Dashboard.jsx)
const fmt = (n) =>
  new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n || 0) + ' Ar';

// Calculer les KPIs depuis les données
const totalFacture = data.reduce((acc, item) => acc + parseFloat(item.total || 0), 0);
const totalPaye    = data.reduce((acc, item) => acc + parseFloat(item.paid || 0), 0);
const totalRestant = totalFacture - totalPaye;
const nbItems      = data.length;
```

### Snippet JSX – Cards KPI
```jsx
<div className="stats stats-vertical lg:stats-horizontal shadow w-full border border-base-300">

  <div className="stat">
    <div className="stat-title">Total facturé</div>
    <div className="stat-value text-primary text-2xl">{fmt(totalFacture)}</div>
    <div className="stat-desc">{nbItems} factures</div>
  </div>

  <div className="stat">
    <div className="stat-title">Payé</div>
    <div className="stat-value text-success text-2xl">{fmt(totalPaye)}</div>
    <div className="stat-desc">↗ encaissé</div>
  </div>

  <div className="stat">
    <div className="stat-title">Restant dû</div>
    <div className="stat-value text-error text-2xl">{fmt(totalRestant)}</div>
    <div className="stat-desc">à encaisser</div>
  </div>

</div>
```

---

---

---

---

## 📌 11 – Context global (useContext)

### Fichiers à créer
```
src/front/context/MonContext.jsx
```

### Fichiers à modifier
```
src/main.jsx   → entourer <App /> avec le Provider
```

### 1. Créer le context
```javascript
// src/front/context/MonContext.jsx
import { createContext, useContext, useState } from 'react';

const MonContext = createContext(null);

export function MonProvider({ children }) {
  const [user, setUser]   = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token') || '');

  const login = (userData, tok) => {
    setUser(userData);
    setToken(tok);
    localStorage.setItem('token', tok);
  };

  const logout = () => {
    setUser(null);
    setToken('');
    localStorage.removeItem('token');
  };

  return (
    <MonContext.Provider value={{ user, token, login, logout }}>
      {children}
    </MonContext.Provider>
  );
}

// Hook raccourci
export function useMon() {
  return useContext(MonContext);
}
```

### 2. Brancher dans main.jsx
```jsx
import { MonProvider } from './front/context/MonContext';

ReactDOM.createRoot(document.getElementById('root')).render(
  <MonProvider>
    <App />
  </MonProvider>
);
```

### 3. Utiliser dans n'importe quel composant
```javascript
import { useMon } from '../context/MonContext';

function NavBar() {
  const { user, logout } = useMon();

  return (
    <div>
      <span>Bonjour {user?.name}</span>
      <button onClick={logout}>Déconnexion</button>
    </div>
  );
}
```

---

---

## 📌 12 – Tri de tableau par colonne

### Fonctions à écrire
```javascript
const [sortKey, setSortKey]   = useState('id');   // colonne active
const [sortDir, setSortDir]   = useState('desc'); // 'asc' | 'desc'

const handleSort = (key) => {
  if (sortKey === key) {
    setSortDir(d => d === 'asc' ? 'desc' : 'asc');
  } else {
    setSortKey(key);
    setSortDir('asc');
  }
};

// Appliquer le tri après le filtre
const sorted = [...filtered].sort((a, b) => {
  const valA = a[sortKey] ?? '';
  const valB = b[sortKey] ?? '';

  if (typeof valA === 'number') {
    return sortDir === 'asc' ? valA - valB : valB - valA;
  }
  return sortDir === 'asc'
    ? String(valA).localeCompare(String(valB))
    : String(valB).localeCompare(String(valA));
});
```

### Snippet JSX – En-têtes cliquables
```jsx
// Composant helper pour l'icône de tri
function SortIcon({ col, sortKey, sortDir }) {
  if (col !== sortKey) return <span className="opacity-20 ml-1">⇅</span>;
  return <span className="ml-1">{sortDir === 'asc' ? '↑' : '↓'}</span>;
}

// Dans le <thead>
<thead>
  <tr>
    {[['id','#'],['ref','Réf'],['label','Label'],['total','Total']].map(([key, label]) => (
      <th
        key={key}
        className="cursor-pointer select-none hover:bg-base-200"
        onClick={() => handleSort(key)}
      >
        {label}
        <SortIcon col={key} sortKey={sortKey} sortDir={sortDir} />
      </th>
    ))}
    <th>Actions</th>
  </tr>
</thead>

{/* Utiliser `sorted` à la place de `filtered` dans le tbody */}
```

---

---

## 📌 13 – Chargement skeleton

### Snippet JSX – Skeleton DaisyUI
```jsx
// Remplace le spinner classique pour un rendu plus pro

if (loading) return (
  <div className="p-6 space-y-4">
    {/* Titre skeleton */}
    <div className="skeleton h-8 w-48 rounded"></div>

    {/* Tableau skeleton – 5 lignes */}
    <div className="overflow-x-auto rounded-box border border-base-300">
      <table className="table w-full">
        <thead>
          <tr>
            {['w-12','w-24','w-40','w-24','w-20'].map((w, i) => (
              <th key={i}><div className={`skeleton h-4 ${w} rounded`}></div></th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 5 }).map((_, i) => (
            <tr key={i}>
              {['w-12','w-24','w-40','w-24','w-20'].map((w, j) => (
                <td key={j}><div className={`skeleton h-4 ${w} rounded`}></div></td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>

    {/* Cards skeleton */}
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="card bg-base-200 p-6 space-y-3">
          <div className="skeleton h-4 w-24 rounded"></div>
          <div className="skeleton h-8 w-32 rounded"></div>
          <div className="skeleton h-3 w-20 rounded"></div>
        </div>
      ))}
    </div>
  </div>
);
```

---

---

## 📌 14 – Graphique (Recharts)

### Installation
```bash
npm install recharts
```

### Fichiers à modifier
```
src/back/pages/MaPage.jsx   → importer et intégrer le graphique
```

### Graphique barres (BarChart)
```jsx
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend
} from 'recharts';

// data = [{ month: 'Jan', total: 5000, paid: 3000 }, ...]

<div className="card bg-base-100 shadow border border-base-300 p-4">
  <h2 className="card-title mb-4">Facturé vs Payé</h2>
  <ResponsiveContainer width="100%" height={300}>
    <BarChart data={monthlyData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
      <CartesianGrid strokeDasharray="3 3" />
      <XAxis dataKey="month" />
      <YAxis />
      <Tooltip formatter={(v) => `${v.toLocaleString('fr-FR')} Ar`} />
      <Legend />
      <Bar dataKey="total" name="Total" fill="#6366f1" radius={[4,4,0,0]} />
      <Bar dataKey="paid"  name="Payé"  fill="#22c55e" radius={[4,4,0,0]} />
    </BarChart>
  </ResponsiveContainer>
</div>
```

### Graphique courbe (LineChart)
```jsx
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

<ResponsiveContainer width="100%" height={250}>
  <LineChart data={monthlyData}>
    <CartesianGrid strokeDasharray="3 3" />
    <XAxis dataKey="month" />
    <YAxis />
    <Tooltip />
    <Line type="monotone" dataKey="total" stroke="#6366f1" strokeWidth={2} dot={{ r: 4 }} />
    <Line type="monotone" dataKey="paid"  stroke="#22c55e" strokeWidth={2} dot={{ r: 4 }} />
  </LineChart>
</ResponsiveContainer>
```

### Transformer monthlyData pour Recharts
```javascript
// Si monthlyData vient de getMonthlyInvoiceSummary()
const chartData = monthlyData.map(m => ({
  month: m.month, // 'YYYY-MM'
  total: Math.round(m.total),
  paid:  Math.round(m.paid),
}));
```

---

---

## 📌 15 – Impression / Print page

### Fonction à écrire
```javascript
// Imprimer toute la page
const handlePrint = () => window.print();

// Imprimer seulement une section
const handlePrintSection = (sectionId) => {
  const el = document.getElementById(sectionId);
  if (!el) return;
  const printContent = el.innerHTML;
  const win = window.open('', '_blank');
  win.document.write(`
    <html><head><title>Impression</title>
    <link rel="stylesheet" href="/index.css">
    </head><body>${printContent}</body></html>
  `);
  win.document.close();
  win.print();
};
```

### CSS print (dans index.css)
```css
@media print {
  /* Masquer les éléments inutiles */
  nav, .navbar, .sidebar, .no-print, button { display: none !important; }

  /* Forcer fond blanc */
  body { background: white !important; color: black !important; }

  /* Éviter les coupures dans les tableaux */
  tr, td { page-break-inside: avoid; }
}
```

### Bouton + zone imprimable
```jsx
<button className="btn btn-outline btn-sm no-print" onClick={handlePrint}>
  🖨️ Imprimer
</button>

{/* Zone à imprimer */}
<div id="print-zone">
  <h1>Rapport mensuel</h1>
  {/* contenu */}
</div>
```

---

---

## 📌 16 – Recherche globale multi-champs

### Fonctions à écrire
```javascript
const [search, setSearch] = useState('');

// Champs sur lesquels chercher
const SEARCH_FIELDS = ['ref', 'label', 'customer_email', 'status'];

const filtered = data.filter(item =>
  SEARCH_FIELDS.some(field =>
    String(item[field] ?? '')
      .toLowerCase()
      .includes(search.toLowerCase())
  )
);

// Highlight du terme trouvé
function highlight(text, term) {
  if (!term) return text;
  const regex = new RegExp(`(${term})`, 'gi');
  return String(text).replace(regex, '<mark>$1</mark>');
}

// Utilisation dans JSX :
// <td dangerouslySetInnerHTML={{ __html: highlight(item.label, search) }} />
```

### Snippet JSX
```jsx
<div className="relative mb-4">
  <input
    type="text"
    className="input input-bordered w-full pl-10"
    placeholder="Recherche sur réf, label, email, statut..."
    value={search}
    onChange={(e) => setSearch(e.target.value)}
  />
  <span className="absolute left-3 top-3 opacity-40">🔍</span>
  {search && (
    <button
      className="absolute right-3 top-3 opacity-40 hover:opacity-100"
      onClick={() => setSearch('')}
    >
      ✕
    </button>
  )}
</div>

<p className="text-sm opacity-50 mb-2">
  {filtered.length} résultat{filtered.length > 1 ? 's' : ''}
  {search && ` pour "${search}"`}
</p>
```

---

---

## 📌 17 – Accordion / Détail dépliable

### Fonctions à écrire
```javascript
const [openId, setOpenId] = useState(null);

const toggleRow = (id) => {
  setOpenId(prev => prev === id ? null : id);
};
```

### Snippet JSX – Table avec ligne dépliable
```jsx
<tbody>
  {data.map(item => (
    <>
      {/* Ligne principale cliquable */}
      <tr
        key={item.id}
        className="cursor-pointer hover"
        onClick={() => toggleRow(item.id)}
      >
        <td>
          <span className="mr-2 text-xs">
            {openId === item.id ? '▼' : '▶'}
          </span>
          {item.ref}
        </td>
        <td>{item.label}</td>
        <td>{item.total}</td>
      </tr>

      {/* Ligne détail dépliable */}
      {openId === item.id && (
        <tr key={`${item.id}-detail`} className="bg-base-200">
          <td colSpan={3} className="p-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div><strong>Email :</strong> {item.email}</div>
              <div><strong>Date :</strong> {item.date}</div>
              <div><strong>Statut :</strong> {item.status}</div>
              <div><strong>Notes :</strong> {item.notes || '—'}</div>
            </div>
          </td>
        </tr>
      )}
    </>
  ))}
</tbody>
```

### Version DaisyUI collapse (alternative)
```jsx
{data.map(item => (
  <div key={item.id} className="collapse collapse-arrow border border-base-300 bg-base-100 mb-2">
    <input type="checkbox" />
    <div className="collapse-title font-semibold">
      {item.ref} — {item.label}
    </div>
    <div className="collapse-content text-sm space-y-1">
      <p>Total : {item.total}</p>
      <p>Statut : {item.status}</p>
      <p>Date : {item.date}</p>
    </div>
  </div>
))}
```

---

---

## 📌 18 – Copier dans le presse-papier

### Fonction à écrire
```javascript
const [copied, setCopied] = useState(null); // stocke l'id copié

const copyToClipboard = async (text, id) => {
  try {
    await navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  } catch (err) {
    console.error('Erreur copie :', err);
  }
};
```

### Snippet JSX
```jsx
{/* Bouton copier référence */}
<button
  className={`btn btn-xs ${copied === item.id ? 'btn-success' : 'btn-ghost'}`}
  onClick={() => copyToClipboard(item.ref, item.id)}
  title="Copier la référence"
>
  {copied === item.id ? '✓ Copié' : '📋'}
</button>

{/* Copier un texte long (ex: lien) */}
<div className="flex items-center gap-2">
  <input
    readOnly
    className="input input-bordered input-sm flex-1"
    value={`https://monsite.com/facture/${item.id}`}
  />
  <button
    className="btn btn-sm btn-outline"
    onClick={() => copyToClipboard(`https://monsite.com/facture/${item.id}`, item.id)}
  >
    {copied === item.id ? '✓' : 'Copier'}
  </button>
</div>
```

---

---

## 📌 19 – Mise à jour optimiste du state

> Met à jour l'UI **immédiatement** avant la réponse de l'API → rendu plus rapide.

### Fonctions à écrire
```javascript
// Suppression optimiste
const handleDelete = async (id) => {
  // 1. Sauvegarder l'état avant
  const backup = [...data];

  // 2. Mettre à jour l'UI immédiatement
  setData(prev => prev.filter(item => item.id !== id));

  try {
    // 3. Appel API
    await deleteItem(id);
    showToast('Supprimé !', 'success');
  } catch (err) {
    // 4. Rollback si erreur
    setData(backup);
    showToast('Erreur, suppression annulée.', 'error');
  }
};

// Modification optimiste
const handleToggleStatus = async (id, currentStatus) => {
  const newStatus = currentStatus === 'active' ? 'inactive' : 'active';
  const backup = [...data];

  // Mise à jour immédiate
  setData(prev => prev.map(item =>
    item.id === id ? { ...item, status: newStatus } : item
  ));

  try {
    await update(id, { status: newStatus });
  } catch {
    setData(backup); // rollback
  }
};
```

### Snippet JSX
```jsx
<button
  className={`btn btn-xs ${item.status === 'active' ? 'btn-success' : 'btn-ghost'}`}
  onClick={() => handleToggleStatus(item.id, item.status)}
>
  {item.status === 'active' ? 'Actif' : 'Inactif'}
</button>
```

---

---

## 📌 20 – Débogage rapide

### Afficher le state dans la page (dev only)
```jsx
{import.meta.env.DEV && (
  <details className="mt-6">
    <summary className="cursor-pointer text-xs opacity-40">🐛 Debug</summary>
    <pre className="text-xs bg-base-300 p-4 rounded overflow-auto max-h-60">
      {JSON.stringify(data, null, 2)}
    </pre>
  </details>
)}
```

### Logger API avec timestamp
```javascript
// Dans api.js (intercepteur request – déjà présent)
api.interceptors.request.use(config => {
  const time = new Date().toLocaleTimeString('fr-FR');
  console.log(`[${time}] ${config.method?.toUpperCase()} ${config.url}`);
  return config;
});
```

### Mesurer le temps d'un appel
```javascript
async function timedFetch(label, fn) {
  console.time(label);
  const result = await fn();
  console.timeEnd(label);
  return result;
}

// Utilisation
const data = await timedFetch('getMonthlyInvoiceSummary', getMonthlyInvoiceSummary);
```

### Vérifier les re-rendus (React DevTools alternatif)
```javascript
import { useRef, useEffect } from 'react';

function useRenderCount(name) {
  const count = useRef(0);
  useEffect(() => {
    count.current++;
    console.log(`[${name}] rendu #${count.current}`);
  });
}

// Dans le composant :
useRenderCount('Dashboard');
```

### Variables d'environnement
```javascript
// .env
VITE_DOLIBARR_API_URL=http://localhost/dolibarr/htdocs/api/index.php
VITE_DOLIBARR_API_KEY=ton-api-key

// Utilisation (prefix VITE_ obligatoire)
const url = import.meta.env.VITE_DOLIBARR_API_URL;

// Vérifier l'environnement
if (import.meta.env.DEV)  console.log('MODE DEV');
if (import.meta.env.PROD) console.log('MODE PROD');
```

---

---

## ➕ Ajouter un nouveau sujet ici

```markdown
## 📌 N – Nom du sujet

### Fichiers à créer
```
chemin/fichier.jsx
```

### Fichiers à modifier
```
src/App.jsx
```

### Fonctions à écrire
```javascript
// code
```

### Snippet JSX
```jsx
// composant
```
```
