# Guide React : Formulaires, Map, Filter, Find, Boucles, useState et useEffect

```javascript
// chapitre Input texte - Approche contrôlée
import { useState, useRef, useEffect } from 'react';

function TextInput() {
  const [textValue, setTextValue] = useState('');
  const handleChange = (e) => setTextValue(e.target.value);
  return <input type="text" value={textValue} onChange={handleChange} />;
}

// chapitre Input texte - Approche non contrôlée avec useRef
function TextInputUncontrolled() {
  const inputRef = useRef(null);
  const handleSubmit = (e) => {
    e.preventDefault();
    console.log(inputRef.current.value);
  };
  return <input type="text" ref={inputRef} />;
}

// chapitre Checkbox simple
function CheckboxSimple() {
  const [isChecked, setIsChecked] = useState(false);
  const handleChange = (e) => setIsChecked(e.target.checked);
  return <input type="checkbox" checked={isChecked} onChange={handleChange} />;
}

// chapitre Checkbox groupe (multiples)
function CheckboxGroup() {
  const [selected, setSelected] = useState([]);
  const handleChange = (e) => {
    const value = e.target.value;
    if (e.target.checked) {
      setSelected([...selected, value]);
    } else {
      setSelected(selected.filter(item => item !== value));
    }
  };
  return (
    <>
      <label><input type="checkbox" value="option1" onChange={handleChange} /> Option 1</label>
      <label><input type="checkbox" value="option2" onChange={handleChange} /> Option 2</label>
    </>
  );
}

// chapitre Radio
function RadioExample() {
  const [selected, setSelected] = useState('');
  const handleChange = (e) => setSelected(e.target.value);
  return (
    <>
      <label><input type="radio" value="homme" checked={selected === 'homme'} onChange={handleChange} /> Homme</label>
      <label><input type="radio" value="femme" checked={selected === 'femme'} onChange={handleChange} /> Femme</label>
    </>
  );
}

// chapitre Select
function SelectExample() {
  const [selected, setSelected] = useState('');
  return (
    <select value={selected} onChange={(e) => setSelected(e.target.value)}>
      <option value="">Choisir</option>
      <option value="option1">Option 1</option>
      <option value="option2">Option 2</option>
    </select>
  );
}

// chapitre Select multiple
function SelectMultiple() {
  const [selected, setSelected] = useState([]);
  const handleChange = (e) => {
    const options = Array.from(e.target.selectedOptions, opt => opt.value);
    setSelected(options);
  };
  return (
    <select multiple value={selected} onChange={handleChange}>
      <option value="option1">Option 1</option>
      <option value="option2">Option 2</option>
    </select>
  );
}

// chapitre Map dans le JSX
function MapExample() {
  const users = ['Alice', 'Bob', 'Charlie'];
  return (
    <ul>
      {users.map((user, index) => (
        <li key={index}>{user}</li>
      ))}
    </ul>
  );
}

// chapitre Map avec objets
function MapObjects() {
  const products = [
    { id: 1, name: 'Ordinateur', price: 1200 },
    { id: 2, name: 'Souris', price: 25 }
  ];
  return (
    <div>
      {products.map(product => (
        <div key={product.id}>
          <h3>{product.name}</h3>
          <p>{product.price}€</p>
        </div>
      ))}
    </div>
  );
}

// chapitre Filter avant Map
function FilterExample() {
  const users = [
    { id: 1, name: 'Alice', age: 25 },
    { id: 2, name: 'Bob', age: 17 },
    { id: 3, name: 'Charlie', age: 30 }
  ];
  return (
    <div>
      {users
        .filter(user => user.age >= 18)
        .map(user => (
          <div key={user.id}>{user.name} - {user.age} ans</div>
        ))
      }
    </div>
  );
}

// chapitre Find (trouver un élément)
function FindExample() {
  const users = [
    { id: 1, name: 'Alice' },
    { id: 2, name: 'Bob' },
    { id: 3, name: 'Charlie' }
  ];
  const foundUser = users.find(user => user.id === 2);
  return <div>{foundUser && foundUser.name}</div>;
}

// chapitre Boucle for traditionnelle (hors return)
function ForLoopExample() {
  const items = ['A', 'B', 'C', 'D'];
  const elements = [];
  for (let i = 0; i < items.length; i++) {
    elements.push(<div key={i}>Élément {i + 1}: {items[i]}</div>);
  }
  return <div>{elements}</div>;
}

// chapitre Boucle for...of
function ForOfLoop() {
  const fruits = ['Pomme', 'Banane', 'Orange'];
  const elements = [];
  for (const fruit of fruits) {
    elements.push(<li key={fruit}>{fruit}</li>);
  }
  return <ul>{elements}</ul>;
}

// chapitre Boucle for...in (pour objets)
function ForInLoop() {
  const user = { nom: 'Dupont', prenom: 'Jean', age: 30 };
  const elements = [];
  for (const key in user) {
    if (user.hasOwnProperty(key)) {
      elements.push(<div key={key}><strong>{key}:</strong> {user[key]}</div>);
    }
  }
  return <div>{elements}</div>;
}

// chapitre Boucle while
function WhileLoop() {
  const numbers = [1, 2, 3, 4, 5];
  const elements = [];
  let i = 0;
  while (i < numbers.length) {
    elements.push(<div key={i}>Nombre: {numbers[i]}</div>);
    i++;
  }
  return <div>{elements}</div>;
}

// chapitre useState avec null
function UseStateNull() {
  const [user, setUser] = useState(null);
  return (
    <div>
      {user === null ? <p>Aucun utilisateur</p> : <p>Utilisateur: {user.name}</p>}
      <button onClick={() => setUser({ id: 1, name: 'Alice' })}>Charger</button>
      <button onClick={() => setUser(null)}>Effacer</button>
    </div>
  );
}

// chapitre useState avec chaîne vide
function UseStateString() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  return (
    <form onSubmit={(e) => { e.preventDefault(); console.log(name, email); }}>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nom" />
      <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" />
      <button type="submit">Envoyer</button>
    </form>
  );
}

// chapitre useState avec tableau vide
function UseStateArray() {
  const [items, setItems] = useState([]);
  const addItem = () => setItems([...items, `Item ${items.length + 1}`]);
  const removeItem = (index) => setItems(items.filter((_, i) => i !== index));
  return (
    <div>
      <button onClick={addItem}>Ajouter</button>
      <ul>
        {items.map((item, index) => (
          <li key={index}>{item} <button onClick={() => removeItem(index)}>X</button></li>
        ))}
      </ul>
    </div>
  );
}

// chapitre useState avec objet vide
function UseStateObject() {
  const [formData, setFormData] = useState({});
  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };
  return (
    <form>
      <input name="nom" onChange={handleChange} placeholder="Nom" />
      <input name="email" onChange={handleChange} placeholder="Email" />
    </form>
  );
}

// chapitre useState avec valeurs par défaut
function UseStateDefault() {
  const [count, setCount] = useState(0);
  const [text, setText] = useState('Valeur par défaut');
  const [list, setList] = useState([1, 2, 3]);
  const [data, setData] = useState({ id: 1, name: 'Test' });
  const [loading, setLoading] = useState(false);
  return <div>Count: {count} | Text: {text} | Liste: {list.join(', ')}</div>;
}

// chapitre useEffect sans dépendances (s'exécute à chaque rendu)
function UseEffectBasic() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    console.log('S\'exécute à chaque rendu', count);
  });
  return <button onClick={() => setCount(count + 1)}>Click: {count}</button>;
}

// chapitre useEffect avec tableau vide (une fois au montage)
function UseEffectMount() {
  const [data, setData] = useState(null);
  useEffect(() => {
    console.log('S\'exécute une seule fois au montage');
    fetch('https://api.example.com/data')
      .then(res => res.json())
      .then(data => setData(data));
    return () => console.log('Cleanup au démontage');
  }, []);
  return <div>{data ? 'Données chargées' : 'Chargement...'}</div>;
}

// chapitre useEffect avec dépendances
function UseEffectDeps() {
  const [count, setCount] = useState(0);
  const [text, setText] = useState('');
  useEffect(() => {
    console.log('count a changé:', count);
  }, [count]);
  useEffect(() => {
    console.log('text a changé:', text);
  }, [text]);
  useEffect(() => {
    console.log('count OU text a changé');
  }, [count, text]);
  return (
    <div>
      <button onClick={() => setCount(count + 1)}>Count: {count}</button>
      <input value={text} onChange={(e) => setText(e.target.value)} />
    </div>
  );
}

// chapitre useEffect avec cleanup (nettoyage)
function UseEffectCleanup() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => {
      setSeconds(s => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);
  return <div>Temps écoulé: {seconds} secondes</div>;
}

// chapitre useEffect avec gestion d'événements
function UseEffectEvents() {
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);
  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  return <div>Largeur: {windowWidth}px</div>;
}

// chapitre Cas pratique complet (useState + useEffect)
function CompleteExample() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetch('https://jsonplaceholder.typicode.com/users')
      .then(res => res.json())
      .then(data => {
        setUsers(data);
        setLoading(false);
      });
  }, []);

  const filteredUsers = users.filter(user =>
    user.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <div>Chargement...</div>;

  return (
    <div>
      <input
        type="text"
        placeholder="Rechercher..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />
      {filteredUsers.map(user => (
        <div key={user.id}>
          <h3>{user.name}</h3>
          <p>{user.email}</p>
        </div>
      ))}
    </div>
  );
}
```