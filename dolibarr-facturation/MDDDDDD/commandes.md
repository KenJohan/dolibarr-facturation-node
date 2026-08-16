# Exemple commandes

## Composant carte – Plus grosses commandes

```jsx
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

---

## Export CSV

### Fonction `exportCSV`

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

    const blob = new Blob([csv], {
        type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "commandes.csv");

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};
```

### Bouton déclencheur

```jsx
<button
    onClick={exportCSV}
    className="btn btn-primary btn-sm"
>
    Export CSV
</button>
```

---

## Route protégée – Chiffre d'affaires

```jsx
<Route path="/admin/chiffre-affaire" element={
    <ProtectedRouteAdmin>
        <ChiffreAffaire />
    </ProtectedRouteAdmin>
} />
```

---

## Carte de navigation – Chiffre d'affaires

```jsx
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
