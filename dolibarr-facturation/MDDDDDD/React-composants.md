# Props – Passage de données parent → enfant

```javascript
// Parent
function Parent() {
  const user = { name: 'Alice', age: 25 };

  return <Child name={user.name} age={user.age} isAdmin={true} />;
}

// Enfant
function Child({ name, age, isAdmin }) {
  return (
    <div>
      <p>{name} ({age} ans)</p>
      {isAdmin && <span>Admin</span>}
    </div>
  );
}
```

---

# Props – Valeurs par défaut (defaultProps)

```javascript
function Button({ label = 'Cliquer', color = 'blue', size = 'md' }) {
  return (
    <button style={{ color }}>
      {label}
    </button>
  );
}

// Utilisation
<Button />                          // label="Cliquer", color="blue"
<Button label="Envoyer" color="red" />
```

---

# Props – Propagation (spread)

```javascript
function Input({ label, ...inputProps }) {
  return (
    <div>
      <label>{label}</label>
      <input {...inputProps} /> {/* type, value, onChange, etc. */}
    </div>
  );
}

// Utilisation
<Input
  label="Email"
  type="email"
  value={email}
  onChange={handleChange}
  placeholder="exemple@mail.com"
/>
```

---

# Props – Children

```javascript
function Card({ title, children }) {
  return (
    <div className="card">
      <h2>{title}</h2>
      <div className="card-body">
        {children}
      </div>
    </div>
  );
}

// Utilisation
<Card title="Mon titre">
  <p>Contenu de la carte</p>
  <button>Action</button>
</Card>
```

---

# Composant réutilisable – Bouton

```javascript
function Button({ label, onClick, variant = 'primary', disabled = false }) {
  const styles = {
    primary:   'btn btn-primary',
    secondary: 'btn btn-secondary',
    danger:    'btn btn-error',
  };

  return (
    <button
      className={styles[variant]}
      onClick={onClick}
      disabled={disabled}
    >
      {label}
    </button>
  );
}

// Utilisation
<Button label="Valider"   onClick={handleSubmit} variant="primary" />
<Button label="Annuler"   onClick={handleCancel} variant="secondary" />
<Button label="Supprimer" onClick={handleDelete} variant="danger" />
```

---

# Composant réutilisable – Liste générique

```javascript
function List({ items, renderItem, emptyMessage = 'Aucun élément' }) {
  if (!items || items.length === 0) return <p>{emptyMessage}</p>;

  return (
    <ul>
      {items.map((item, index) => (
        <li key={item.id || index}>
          {renderItem(item)}
        </li>
      ))}
    </ul>
  );
}

// Utilisation
<List
  items={users}
  renderItem={(user) => <span>{user.name} - {user.email}</span>}
  emptyMessage="Aucun utilisateur"
/>
```

---

# Composant Modal réutilisable

```javascript
function Modal({ isOpen, onClose, title, children }) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <h3>{title}</h3>
        <div>{children}</div>
        <button onClick={onClose}>Fermer</button>
      </div>
    </div>
  );
}

// Utilisation
const [open, setOpen] = useState(false);

<button onClick={() => setOpen(true)}>Ouvrir</button>

<Modal isOpen={open} onClose={() => setOpen(false)} title="Confirmation">
  <p>Êtes-vous sûr ?</p>
  <button onClick={() => setOpen(false)}>Confirmer</button>
</Modal>
```

---

# PropTypes (validation)

```javascript
import PropTypes from 'prop-types';

function UserCard({ name, age, isAdmin, onClick }) {
  return <div onClick={onClick}>{name} - {age}</div>;
}

UserCard.propTypes = {
  name:    PropTypes.string.isRequired,
  age:     PropTypes.number.isRequired,
  isAdmin: PropTypes.bool,
  onClick: PropTypes.func,
};
```
