# Form text
```javascript
import { useState } from 'react';

function MyForm() {
  const [textValue, setTextValue] = useState('');

  const handleChange = (e) => {
    setTextValue(e.target.value);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Valeur input:', textValue);
  };

  return (
    <form onSubmit={handleSubmit}>
      <input 
        type="text" 
        value={textValue} 
        onChange={handleChange} 
      />
      <button type="submit">Envoyer</button>
    </form>
  );
}
```

# Form select
```javascript
function SelectExample() {
  const [selectedOption, setSelectedOption] = useState('');

  const handleChange = (e) => {
    setSelectedOption(e.target.value);
    console.log('Option sélectionnée:', e.target.value);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Valeur select:', selectedOption);
  };

  return (
    <form onSubmit={handleSubmit}>
      <select value={selectedOption} onChange={handleChange}>
        <option value="">Choisir une option</option>
        <option value="option1">Option 1</option>
        <option value="option2">Option 2</option>
        <option value="option3">Option 3</option>
      </select>
      <button type="submit">Envoyer</button>
    </form>
  );
}
```

# Form select multiples
```javascript
function SelectMultipleExample() {
  const [selectedOptions, setSelectedOptions] = useState([]);

  const handleChange = (e) => {
    const options = Array.from(e.target.selectedOptions, option => option.value);
    setSelectedOptions(options);
    console.log('Options sélectionnées:', options);
  };

  return (
    <div>
      <select multiple value={selectedOptions} onChange={handleChange}>
        <option value="option1">Option 1</option>
        <option value="option2">Option 2</option>
        <option value="option3">Option 3</option>
      </select>
      <p>Sélections: {selectedOptions.join(', ')}</p>
    </div>
  );
}
```

# Form checkbox
```javascript
function CheckboxExample() {
  const [isChecked, setIsChecked] = useState(false);

  const handleChange = (e) => {
    setIsChecked(e.target.checked);
    console.log('Checkbox cochée ?', e.target.checked);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Valeur finale:', isChecked);
  };

  return (
    <form onSubmit={handleSubmit}>
      <label>
        <input 
          type="checkbox" 
          checked={isChecked} 
          onChange={handleChange} 
        />
        Accepter les conditions
      </label>
      <button type="submit">Envoyer</button>
    </form>
  );
}
```

# Form Checkbox group
```javascript
function CheckboxGroup() {
  const [selectedOptions, setSelectedOptions] = useState([]);

  const handleChange = (e) => {
    const value = e.target.value;
    if (e.target.checked) {
      setSelectedOptions([...selectedOptions, value]);
    } else {
      setSelectedOptions(selectedOptions.filter(option => option !== value));
    }
  };

  return (
    <div>
      <label>
        <input 
          type="checkbox" 
          value="option1" 
          onChange={handleChange} 
        />
        Option 1
      </label>
      <label>
        <input 
          type="checkbox" 
          value="option2" 
          onChange={handleChange} 
        />
        Option 2
      </label>
      <p>Valeurs sélectionnées: {selectedOptions.join(', ')}</p>
    </div>
  );
}
```

# Form Radio
```javascript
function RadioExample() {
  const [selectedValue, setSelectedValue] = useState('');

  const handleChange = (e) => {
    setSelectedValue(e.target.value);
    console.log('Radio sélectionnée:', e.target.value);
  };

  return (
    <div>
      <label>
        <input 
          type="radio" 
          value="homme" 
          checked={selectedValue === 'homme'} 
          onChange={handleChange} 
        />
        Homme
      </label>
      <label>
        <input 
          type="radio" 
          value="femme" 
          checked={selectedValue === 'femme'} 
          onChange={handleChange} 
        />
        Femme
      </label>
      <p>Valeur sélectionnée: {selectedValue}</p>
    </div>
  );
}
```

# Form ALL
```javascript
function CompleteForm() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    newsletter: false,
    gender: '',
    country: ''
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Données du formulaire:', formData);
  };

  return (
    <form onSubmit={handleSubmit}>
      <input 
        name="name"
        type="text"
        value={formData.name}
        onChange={handleChange}
        placeholder="Nom"
      />
      
      <input 
        name="email"
        type="email"
        value={formData.email}
        onChange={handleChange}
        placeholder="Email"
      />
      
      <label>
        <input 
          name="newsletter"
          type="checkbox"
          checked={formData.newsletter}
          onChange={handleChange}
        />
        S'abonner à la newsletter
      </label>
      
      <label>
        <input 
          name="gender"
          type="radio"
          value="homme"
          checked={formData.gender === 'homme'}
          onChange={handleChange}
        />
        Homme
      </label>
      
      <select 
        name="country"
        value={formData.country}
        onChange={handleChange}
      >
        <option value="">Choisir un pays</option>
        <option value="fr">France</option>
        <option value="be">Belgique</option>
      </select>
      
      <button type="submit">Envoyer</button>
    </form>
  );
}
```


# Top commandes
```javascript
    const topOrders =
      [...completed]
          .sort(
              (a, b) =>
                  parseFloat(b.grand_total || 0) -
                  parseFloat(a.grand_total || 0)
          )
          .slice(0, 5);
          ```


# Exemple commandes
```
    <div className="card bg-base-200 border border-base-300 shadow p-6">
        <h2 className="text-lg font-bold mb-4">
            💰 Plus grosses commandes
        </h2>

        <div className="space-y-3">
            {topOrders.map((o) => (
                <div
                    key={o.id}
                    className="flex justify-between items-center"
                >
                    <div>
                        <p className="font-semibold">
                            #{o.increment_id}
                        </p>

                        <p className="text-xs opacity-50">
                            {o.customer_email}
                        </p>
                    </div>

                    <p className="font-bold text-success">
                        {fmt(o.grand_total)}
                    </p>
                </div>
            ))}
        </div>
    </div>
```


# Exemple commandes
```javascript
        const exportCSV = () => {

            const rows = orders.map((o) => ({
                id: o.increment_id,
                client: `${o.customer_first_name} ${o.customer_last_name}`,
                email: o.customer_email,
                total: o.grand_total,
                status: o.status,
                date: o.created_at,
            }));

            const csv =
                [
                    Object.keys(rows[0]).join(","),
                    ...rows.map((r) =>
                        Object.values(r).join(",")
                    ),
                ].join("\n");

            const blob =
                new Blob([csv], {
                    type: "text/csv;charset=utf-8;",
                });

            const url =
                URL.createObjectURL(blob);

            const link =
                document.createElement("a");

            link.href = url;
            link.setAttribute(
                "download",
                "commandes.csv"
            );

            document.body.appendChild(link);

            link.click();

            document.body.removeChild(link);
        };


        <button
          onClick={exportCSV}
          className="btn btn-primary btn-sm"
      >
          Export CSV
      </button>
```

```
<Route path="/admin/chiffre-affaire" element={
  <ProtectedRouteAdmin>
  <ChiffreAffaire />
  
  </ProtectedRouteAdmin>
  } />
```

```
<div className="card bg-base-200 shadow-lg hover:shadow-xl transition-shadow duration-200 border border-base-300">
    <div className="card-body">
        <TrendingUp size={32} className="text-accent mb-2" />
        <h2 className="card-title text-lg font-bold">Chiffre d'affaires</h2>
        <p className="text-sm opacity-60 flex-1">Analyse des ventes et statistiques.</p>
        <div className="card-actions mt-4">
            <button
                onClick={() => navigate("/admin/chiffre-affaire")}
                className="btn btn-accent btn-sm w-full"
            >
                Voir les comptes
            </button>
        </div>
    </div>
</div>
```