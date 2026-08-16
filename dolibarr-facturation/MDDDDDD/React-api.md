# fetch – GET

```javascript
import { useState, useEffect } from 'react';

function Users() {
  const [users, setUsers]     = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('https://api.example.com/users')
      .then(res => res.json())
      .then(data => { setUsers(data); setLoading(false); })
      .catch(err => console.error(err));
  }, []);

  if (loading) return <p>Chargement...</p>;
  return <ul>{users.map(u => <li key={u.id}>{u.name}</li>)}</ul>;
}
```

---

# fetch – POST

```javascript
const createUser = async (userData) => {
  const res = await fetch('https://api.example.com/users', {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(userData),
  });

  if (!res.ok) throw new Error('Erreur création');

  const data = await res.json();
  return data;
};

// Utilisation
const handleSubmit = async (e) => {
  e.preventDefault();
  const newUser = await createUser({ name: 'Jean', email: 'jean@mail.com' });
  console.log(newUser);
};
```

---

# fetch – PUT / PATCH

```javascript
// PUT : remplace entièrement
const updateUser = async (id, userData) => {
  const res = await fetch(`https://api.example.com/users/${id}`, {
    method:  'PUT',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(userData),
  });
  return res.json();
};

// PATCH : modifie partiellement
const patchUser = async (id, changes) => {
  const res = await fetch(`https://api.example.com/users/${id}`, {
    method:  'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(changes),
  });
  return res.json();
};
```

---

# fetch – DELETE

```javascript
const deleteUser = async (id) => {
  await fetch(`https://api.example.com/users/${id}`, {
    method: 'DELETE',
  });
};

// Utilisation avec mise à jour du state
const handleDelete = async (id) => {
  await deleteUser(id);
  setUsers(prev => prev.filter(u => u.id !== id));
};
```

---

# fetch avec token (Authorization)

```javascript
const fetchProtected = async (url) => {
  const token = localStorage.getItem('token');

  const res = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type':  'application/json',
    },
  });

  if (res.status === 401) {
    // token expiré → rediriger vers login
    window.location.href = '/login';
    return;
  }

  return res.json();
};
```

---

# Axios – GET

```javascript
import axios from 'axios';

// Instance globale (à mettre dans api.js)
const api = axios.create({
  baseURL: 'https://api.example.com',
  headers: {
    Authorization: `Bearer ${localStorage.getItem('token')}`,
  },
});

// GET
const { data } = await api.get('/users');

// POST
const { data: newUser } = await api.post('/users', { name: 'Jean' });

// PUT
await api.put(`/users/${id}`, updatedData);

// DELETE
await api.delete(`/users/${id}`);
```

---

# Gestion d'erreurs complète

```javascript
function App() {
  const [data, setData]     = useState(null);
  const [error, setError]   = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('https://api.example.com/data');
      if (!res.ok) throw new Error(`Erreur ${res.status}`);
      const json = await res.json();
      setData(json);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  if (loading) return <p>Chargement...</p>;
  if (error)   return <p>Erreur : {error}</p>;
  if (!data)   return null;

  return <div>{data.title}</div>;
}
```
