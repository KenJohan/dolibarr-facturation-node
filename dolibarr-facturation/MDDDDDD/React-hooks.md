# useCallback

Évite de recréer une fonction à chaque rendu.
```javascript
import { useState, useCallback } from 'react';

function Parent() {
  const [count, setCount] = useState(0);

  const handleClick = useCallback(() => {
    console.log('click');
  }, []); // ne se recrée pas

  return <Child onClick={handleClick} />;
}
```

---

# useMemo

Mémorise le résultat d'un calcul coûteux.
```javascript
import { useState, useMemo } from 'react';

function App() {
  const [numbers] = useState([1, 2, 3, 4, 5]);

  const total = useMemo(() => {
    return numbers.reduce((acc, n) => acc + n, 0);
  }, [numbers]); // recalcule seulement si numbers change

  return <div>Total: {total}</div>;
}
```

---

# useRef

Accéder à un élément DOM ou stocker une valeur sans re-rendu.
```javascript
import { useRef } from 'react';

function FocusInput() {
  const inputRef = useRef(null);

  const handleFocus = () => {
    inputRef.current.focus();
  };

  return (
    <>
      <input ref={inputRef} type="text" />
      <button onClick={handleFocus}>Focus</button>
    </>
  );
}
```

**Valeur persistante (sans re-rendu)**
```javascript
function Counter() {
  const countRef = useRef(0);

  const increment = () => {
    countRef.current += 1;
    console.log(countRef.current); // pas de re-rendu
  };

  return <button onClick={increment}>+</button>;
}
```

---

# useContext

Partager des données sans prop drilling.
```javascript
import { createContext, useContext, useState } from 'react';

const ThemeContext = createContext(null);

function App() {
  const [theme, setTheme] = useState('dark');

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      <Child />
    </ThemeContext.Provider>
  );
}

function Child() {
  const { theme, setTheme } = useContext(ThemeContext);

  return (
    <div>
      <p>Theme: {theme}</p>
      <button onClick={() => setTheme('light')}>Light</button>
    </div>
  );
}
```

---

# useReducer

Alternative à useState pour une logique complexe.
```javascript
import { useReducer } from 'react';

const initialState = { count: 0 };

function reducer(state, action) {
  switch (action.type) {
    case 'increment': return { count: state.count + 1 };
    case 'decrement': return { count: state.count - 1 };
    case 'reset':     return initialState;
    default:          return state;
  }
}

function Counter() {
  const [state, dispatch] = useReducer(reducer, initialState);

  return (
    <>
      <p>Count: {state.count}</p>
      <button onClick={() => dispatch({ type: 'increment' })}>+</button>
      <button onClick={() => dispatch({ type: 'decrement' })}>-</button>
      <button onClick={() => dispatch({ type: 'reset' })}>Reset</button>
    </>
  );
}
```

---

# Custom Hook

Créer son propre hook réutilisable.
```javascript
// hooks/useFetch.js
import { useState, useEffect } from 'react';

function useFetch(url) {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  useEffect(() => {
    fetch(url)
      .then(res => res.json())
      .then(data => { setData(data); setLoading(false); })
      .catch(err => { setError(err); setLoading(false); });
  }, [url]);

  return { data, loading, error };
}

// Utilisation
function App() {
  const { data, loading, error } = useFetch('https://api.example.com/users');

  if (loading) return <p>Chargement...</p>;
  if (error)   return <p>Erreur !</p>;

  return <div>{data.name}</div>;
}
```
