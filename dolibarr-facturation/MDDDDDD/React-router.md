# React Router – Bases

```javascript
import { BrowserRouter, Routes, Route } from 'react-router-dom';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/"        element={<Home />} />
        <Route path="/about"   element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="*"        element={<NotFound />} /> {/* 404 */}
      </Routes>
    </BrowserRouter>
  );
}
```

---

# Routes imbriquées (Layout)

```javascript
// Layout avec <Outlet /> pour afficher les enfants
import { Outlet } from 'react-router-dom';

function MainLayout() {
  return (
    <div>
      <nav>Navbar</nav>
      <main>
        <Outlet /> {/* Les routes enfants s'affichent ici */}
      </main>
    </div>
  );
}

// App.jsx
<Route path="/admin" element={<MainLayout />}>
  <Route path="dashboard" element={<Dashboard />} />
  <Route path="users"     element={<Users />} />
</Route>
// URL : /admin/dashboard, /admin/users
```

---

# Paramètre URL (useParams)

```javascript
import { useParams } from 'react-router-dom';

// Route : <Route path="/users/:id" element={<UserDetail />} />
function UserDetail() {
  const { id } = useParams();

  return <div>ID utilisateur : {id}</div>;
}
```

---

# Navigation (useNavigate)

```javascript
import { useNavigate } from 'react-router-dom';

function LoginPage() {
  const navigate = useNavigate();

  const handleLogin = () => {
    // ... logique login
    navigate('/dashboard');        // aller à
    navigate(-1);                  // retour arrière
    navigate('/home', { replace: true }); // sans historique
  };

  return <button onClick={handleLogin}>Se connecter</button>;
}
```

---

# Lien (Link et NavLink)

```javascript
import { Link, NavLink } from 'react-router-dom';

function Navbar() {
  return (
    <nav>
      {/* Link simple */}
      <Link to="/">Accueil</Link>
      <Link to="/about">À propos</Link>

      {/* NavLink – ajoute className "active" automatiquement */}
      <NavLink
        to="/contact"
        className={({ isActive }) => isActive ? 'actif' : ''}
      >
        Contact
      </NavLink>
    </nav>
  );
}
```

---

# Query Params (useSearchParams)

```javascript
import { useSearchParams } from 'react-router-dom';

// URL : /products?category=shoes&sort=price
function Products() {
  const [searchParams, setSearchParams] = useSearchParams();

  const category = searchParams.get('category'); // "shoes"
  const sort     = searchParams.get('sort');     // "price"

  const changeCategory = (cat) => {
    setSearchParams({ category: cat, sort });
  };

  return (
    <div>
      <p>Catégorie: {category}</p>
      <button onClick={() => changeCategory('bags')}>Sacs</button>
    </div>
  );
}
```

---

# Route protégée

```javascript
import { Navigate } from 'react-router-dom';

function ProtectedRoute({ children }) {
  const isAuth = localStorage.getItem('token');

  if (!isAuth) return <Navigate to="/login" replace />;

  return children;
}

// Utilisation
<Route
  path="/admin"
  element={
    <ProtectedRoute>
      <AdminPage />
    </ProtectedRoute>
  }
/>
```

---

# useLocation

```javascript
import { useLocation } from 'react-router-dom';

function App() {
  const location = useLocation();

  console.log(location.pathname); // "/about"
  console.log(location.search);   // "?id=5"
  console.log(location.state);    // données passées par navigate

  return <div>Page : {location.pathname}</div>;
}
```
