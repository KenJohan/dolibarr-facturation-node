# DOLIBARR – Fonctions, Données & Remises

> Chaque sujet = **une fonction ou fonctionnalité prête à copier** + comment l'utiliser avec l'API Dolibarr.
> Organisé par thème : Remises, Factures, Produits, Tiers, Commandes, Paiements, Stocks...
> Base URL API : `https://votre-dolibarr.com/api/index.php`

---

## 🗂️ TABLE DES SUJETS

| #  | Sujet | Thème |
|----|---|---|
| 1  | [getRemiseClient](#-1--getremiseclient) | Remise |
| 2  | [appliquerRemiseLigne](#-2--appliquerremiselignie) | Remise |
| 3  | [calcRemisePalier](#-3--calcremisepalier) | Remise |
| 4  | [remiseGlobaleFacture](#-4--remiseglobalefacture) | Remise |
| 5  | [getFactures](#-5--getfactures) | Factures |
| 6  | [getFactureById](#-6--getfacturebyid) | Factures |
| 7  | [getLignesFacture](#-7--getlignesfacture) | Factures |
| 8  | [createFacture](#-8--createfacture) | Factures |
| 9  | [validerFacture](#-9--validerfacture) | Factures |
| 10 | [getProduits](#-10--getproduits) | Produits |
| 11 | [getProduitById](#-11--getproduitbyid) | Produits |
| 12 | [getPrixProduit](#-12--getprixproduit) | Produits |
| 13 | [getTiers](#-13--gettiers) | Tiers |
| 14 | [getTiersById](#-14--gettiersbyid) | Tiers |
| 15 | [getCommandes](#-15--getcommandes) | Commandes |
| 16 | [createCommande](#-16--createcommande) | Commandes |
| 17 | [validerCommande](#-17--validercommande) | Commandes |
| 18 | [getPaiements](#-18--getpaiements) | Paiements |
| 19 | [ajouterPaiement](#-19--ajouterpaiement) | Paiements |
| 20 | [getStockProduit](#-20--getstockproduit) | Stocks |
| 21 | [getMouvementsStock](#-21--getmouvementsstock) | Stocks |
| 22 | [getProformas](#-22--getproformas) | Proformas |
| 23 | [convertirProformaFacture](#-23--convertirproformafacture) | Proformas |
| 24 | [getCategories](#-24--getcategories) | Catégories |
| 25 | [getContactsTiers](#-25--getcontactstiers) | Contacts |
| 26 | [statusFactureLabel](#-26--statusfacturelabel) | Statuts |
| 27 | [statusCommandeLabel](#-27--statuscommandelabel) | Statuts |
| 28 | [buildSqlFilter](#-28--buildsqlfilter) | Filtres API |
| 29 | [calcTotalLignes](#-29--calctotallignes) | Calculs |
| 30 | [calcTVA](#-30--calctva) | Calculs |
| 31 | [createAvecRemise + date_limite](#-31--createavecremise--datelimite) | Remise / Sécurité |
| 32 | [listePaiementsParFacture](#-32--listepaiementsparfacture) | Paiements |

---

---

## 📌 1 – getRemiseClient

Récupère le taux de remise associé à un tiers (client) dans Dolibarr.

```javascript
// src/back/services/remiseService.js
import { get } from './api';

// Récupère le tiers et extrait son taux de remise commercial
const getRemiseClient = async (tiersId) => {
  const tiers = await get(`/thirdparties/${tiersId}`);
  // remise_client = champ "remise_percent" dans Dolibarr
  return {
    tiersId:   tiers.id,
    nom:       tiers.name,
    remisePct: parseFloat(tiers.remise_percent || 0),
  };
};
```

**Utilisation**
```javascript
import { getRemiseClient } from '../services/remiseService';

const remise = await getRemiseClient(42);
console.log(remise.remisePct); // → 10  (10% de remise)

// Appliquer au prix
const prixNet = prixBrut * (1 - remise.remisePct / 100);
```

---

## 📌 2 – appliquerRemiseLigne

Calcule le prix net d'une ligne de facture/commande après remise ligne.

```javascript
// Remise en % sur une ligne
const appliquerRemiseLigne = (prixUnitaire, quantite, remisePct = 0) => {
  const brut       = prixUnitaire * quantite;
  const montantRem = brut * (remisePct / 100);
  const net        = brut - montantRem;

  return {
    prixUnitaire,
    quantite,
    remisePct,
    montantBrut:   parseFloat(brut.toFixed(2)),
    montantRemise: parseFloat(montantRem.toFixed(2)),
    montantNet:    parseFloat(net.toFixed(2)),
  };
};
```

**Utilisation**
```javascript
appliquerRemiseLigne(100, 3, 10);
// → { prixUnitaire: 100, quantite: 3, remisePct: 10,
//     montantBrut: 300, montantRemise: 30, montantNet: 270 }

appliquerRemiseLigne(50.5, 2, 0);
// → { montantBrut: 101, montantRemise: 0, montantNet: 101 }

// Dans JSX
const ligne = appliquerRemiseLigne(item.price, item.qty, item.remise_percent);
<td>{ligne.montantNet} Ar</td>
<td className="text-error">-{ligne.montantRemise} Ar</td>
```

---

## 📌 3 – calcRemisePalier

Détermine automatiquement le taux de remise selon le montant total (règles palier).

```javascript
// Règles palier définies manuellement ou chargées depuis Dolibarr
const calcRemisePalier = (montantTotal, paliers = []) => {
  if (!paliers.length) return { pct: 0, label: 'Aucune remise' };

  const palier = paliers
    .filter(p => montantTotal >= p.min && montantTotal < p.max)
    .pop();

  return palier
    ? { pct: palier.pct, label: palier.label }
    : { pct: 0, label: 'Hors palier' };
};

// Paliers par défaut (à adapter)
const PALIERS_REMISE = [
  { min: 0,     max: 500,      pct: 0,  label: 'Pas de remise' },
  { min: 500,   max: 1000,     pct: 5,  label: 'Remise 5%' },
  { min: 1000,  max: 5000,     pct: 10, label: 'Remise 10%' },
  { min: 5000,  max: Infinity, pct: 15, label: 'Remise fidélité 15%' },
];
```

**Utilisation**
```javascript
calcRemisePalier(750, PALIERS_REMISE);
// → { pct: 5, label: 'Remise 5%' }

calcRemisePalier(6000, PALIERS_REMISE);
// → { pct: 15, label: 'Remise fidélité 15%' }

// Usage complet
const totalCmd = calcTotal(lignes, 'montantBrut');
const { pct, label } = calcRemisePalier(totalCmd, PALIERS_REMISE);
const totalNet = totalCmd * (1 - pct / 100);
```

---

## 📌 4 – remiseGlobaleFacture

Calcule et affiche le résumé d'une remise globale sur une facture entière.

```javascript
// Résumé complet d'une facture avec remise globale
const remiseGlobaleFacture = (lignes, remiseGlobalePct = 0, tauxTVA = 20) => {
  const totalHT    = lignes.reduce((sum, l) => sum + (l.total_ht || 0), 0);
  const montantRem = totalHT * (remiseGlobalePct / 100);
  const netHT      = totalHT - montantRem;
  const montantTVA = netHT * (tauxTVA / 100);
  const totalTTC   = netHT + montantTVA;

  return {
    totalHT:       parseFloat(totalHT.toFixed(2)),
    remisePct:     remiseGlobalePct,
    montantRemise: parseFloat(montantRem.toFixed(2)),
    netHT:         parseFloat(netHT.toFixed(2)),
    tauxTVA,
    montantTVA:    parseFloat(montantTVA.toFixed(2)),
    totalTTC:      parseFloat(totalTTC.toFixed(2)),
  };
};
```

**Utilisation**
```javascript
const lignes = [
  { total_ht: 500 },
  { total_ht: 300 },
  { total_ht: 200 },
];

const resume = remiseGlobaleFacture(lignes, 10, 20);
// → { totalHT:1000, remisePct:10, montantRemise:100,
//     netHT:900, montantTVA:180, totalTTC:1080 }

// Affichage JSX
<div className="stats shadow">
  <div className="stat">
    <div className="stat-title">Total HT</div>
    <div className="stat-value">{fmt(resume.totalHT)}</div>
  </div>
  <div className="stat">
    <div className="stat-title">Remise {resume.remisePct}%</div>
    <div className="stat-value text-error">- {fmt(resume.montantRemise)}</div>
  </div>
  <div className="stat">
    <div className="stat-title">Total TTC</div>
    <div className="stat-value text-primary">{fmt(resume.totalTTC)}</div>
  </div>
</div>
```

---

---

## 📌 5 – getFactures

Récupère la liste des factures depuis l'API Dolibarr.

```javascript
// src/back/services/factureService.js
import { get } from './api';

export const getFactures = async (params = {}) => {
  return await get('/invoices', {
    limit:     params.limit    || 100,
    sortfield: params.sortfield|| 't.rowid',
    sortorder: params.sortorder|| 'DESC',
    ...params,
  });
};

// Filtrer par statut (0=brouillon, 1=validée, 2=payée, 3=abandonnée)
export const getFacturesByStatut = async (statut) => {
  return await get('/invoices', {
    limit:      200,
    sortfield:  't.rowid',
    sortorder:  'DESC',
    sqlfilters: `(t.fk_statut:=:${statut})`,
  });
};

// Filtrer par tiers
export const getFacturesByTiers = async (tiersId) => {
  return await get('/invoices', {
    limit:      200,
    sortfield:  't.rowid',
    sortorder:  'DESC',
    sqlfilters: `(t.fk_soc:=:${tiersId})`,
  });
};
```

**Utilisation**
```javascript
import { getFactures, getFacturesByStatut } from '../services/factureService';

// Toutes les factures
const factures = await getFactures();

// Seulement les factures validées non payées
const nonPayees = await getFacturesByStatut(1);

// Dans useEffect
useEffect(() => {
  getFactures({ limit: 50, sortorder: 'DESC' })
    .then(setData)
    .catch(err => setError(err.message));
}, []);
```

---

## 📌 6 – getFactureById

Récupère le détail complet d'une facture par son ID.

```javascript
export const getFactureById = async (id) => {
  return await get(`/invoices/${id}`);
};

// Avec lignes incluses (Dolibarr renvoie les lignes dans l'objet)
export const getFactureAvecLignes = async (id) => {
  const facture = await get(`/invoices/${id}`);
  return {
    ...facture,
    lines:    facture.lines || [],
    nbLignes: (facture.lines || []).length,
  };
};
```

**Utilisation**
```javascript
// Dans une page de détail
const { id } = useParams();

useEffect(() => {
  getFactureAvecLignes(id).then(f => {
    setFacture(f);
    setLignes(f.lines);
  });
}, [id]);

// Afficher la référence
<h1>{facture?.ref}</h1>
<p>Client : {facture?.socid}</p>
<p>Lignes : {facture?.nbLignes}</p>
```

---

## 📌 7 – getLignesFacture

Récupère les lignes d'une facture (produits, quantités, prix, remises).

```javascript
export const getLignesFacture = async (factureId) => {
  return await get(`/invoices/${factureId}/lines`);
};

// Enrichir les lignes avec calculs
const enrichirLignes = (lines = []) =>
  lines.map(line => ({
    ...line,
    montantBrut:   parseFloat((line.subprice * line.qty).toFixed(2)),
    montantRemise: parseFloat((line.subprice * line.qty * (line.remise_percent / 100)).toFixed(2)),
    montantNet:    parseFloat((line.total_ht  || 0).toFixed(2)),
    montantTVA:    parseFloat((line.total_tva || 0).toFixed(2)),
    montantTTC:    parseFloat((line.total_ttc || 0).toFixed(2)),
  }));
```

**Utilisation**
```javascript
const lignes = await getLignesFacture(factureId);
const lignesEnrichies = enrichirLignes(lignes);

// Dans le tableau JSX
{lignesEnrichies.map((ligne) => (
  <tr key={ligne.id}>
    <td>{ligne.desc}</td>
    <td>{ligne.qty}</td>
    <td>{fmt(ligne.subprice)}</td>
    <td className="text-warning">{ligne.remise_percent}%</td>
    <td>{fmt(ligne.montantNet)}</td>
  </tr>
))}
```

---

## 📌 8 – createFacture

Crée une nouvelle facture dans Dolibarr via l'API.

```javascript
import { post } from './api';

export const createFacture = async (data) => {
  const payload = {
    socid:         data.tiersId,
    type:          0,                      // 0 = facture standard
    date:          data.date || Math.floor(Date.now() / 1000),
    note_publique: data.notePublique || '',
    note_privee:   data.notePrivee   || '',
    lines: (data.lignes || []).map(l => ({
      fk_product:     l.produitId || null,
      desc:           l.description,
      subprice:       l.prixUnitaire,
      qty:            l.quantite,
      remise_percent: l.remisePct || 0,
      tva_tx:         l.tauxTVA  || 20,
    })),
  };

  return await post('/invoices', payload);
};
```

**Utilisation**
```javascript
const nouvelleFacture = await createFacture({
  tiersId: 42,
  date:    Math.floor(Date.now() / 1000),
  lignes: [
    { description: 'Produit A', prixUnitaire: 100, quantite: 2, remisePct: 5 },
    { produitId: 15, description: 'Service B', prixUnitaire: 200, quantite: 1 },
  ],
});

console.log(nouvelleFacture.id);  // → ID de la facture créée
console.log(nouvelleFacture.ref); // → ex: "FA2025-0042"
```

---

## 📌 9 – validerFacture

Valide une facture brouillon (passe de statut 0 → 1).

```javascript
import { post } from './api';

export const validerFacture = async (factureId) => {
  return await post(`/invoices/${factureId}/validate`, {});
};

// Marquer comme payée
export const cloturerFacture = async (factureId) => {
  return await post(`/invoices/${factureId}/settopaid`, {});
};
```

**Utilisation**
```javascript
// Valider une facture brouillon
await validerFacture(factureId);
showToast('Facture validée !');
await loadData();

// Dans un bouton
<button
  className="btn btn-success btn-sm"
  onClick={async () => {
    await validerFacture(item.id);
    setData(prev => prev.map(f =>
      f.id === item.id ? { ...f, statut: 1 } : f
    ));
    showToast('Facture validée !');
  }}
>
  ✅ Valider
</button>
```

---

---

## 📌 10 – getProduits

Récupère la liste des produits/services depuis Dolibarr.

```javascript
// src/back/services/produitService.js
import { get } from './api';

export const getProduits = async (params = {}) => {
  return await get('/products', {
    limit:     params.limit     || 200,
    sortfield: params.sortby    || 't.label',
    sortorder: params.sortorder || 'ASC',
    ...params,
  });
};

// Seulement les produits (type=0) ou services (type=1)
export const getProduitsByType = async (type = 0) => {
  return await get('/products', {
    limit:     500,
    type,
    sortfield: 't.label',
    sortorder: 'ASC',
  });
};

// Recherche par label
export const rechercherProduit = async (terme) => {
  return await get('/products', {
    limit:      50,
    sqlfilters: `(t.label:like:'%${terme}%')`,
  });
};
```

**Utilisation**
```javascript
// Tous les produits
const produits = await getProduits();

// Seulement les services
const services = await getProduitsByType(1);

// Recherche
const results = await rechercherProduit('ordinateur');

// Select dans un formulaire
<select name="produitId" onChange={handleChange}>
  <option value="">-- Choisir un produit --</option>
  {produits.map(p => (
    <option key={p.id} value={p.id}>
      {p.ref} – {p.label} ({fmt(p.price)} Ar)
    </option>
  ))}
</select>
```

---

## 📌 11 – getProduitById

Récupère le détail d'un produit (prix, stock, TVA, remises...).

```javascript
export const getProduitById = async (id) => {
  return await get(`/products/${id}`);
};

// Extraire les infos utiles d'un produit Dolibarr
const extraireInfoProduit = (produit) => ({
  id:          produit.id,
  ref:         produit.ref,
  label:       produit.label,
  description: produit.description,
  prix:        parseFloat(produit.price     || 0),
  prixTTC:     parseFloat(produit.price_ttc || 0),
  tauxTVA:     parseFloat(produit.tva_tx    || 0),
  stock:       parseFloat(produit.stock_reel|| 0),
  type:        produit.type === '1' ? 'Service' : 'Produit',
  statut:      produit.status === '1' ? 'Actif' : 'Inactif',
});
```

**Utilisation**
```javascript
const raw     = await getProduitById(15);
const produit = extraireInfoProduit(raw);

console.log(produit.prix);   // → 150.00
console.log(produit.stock);  // → 42
console.log(produit.type);   // → "Produit"

// Affichage
<h2>{produit.label}</h2>
<p>{produit.ref}</p>
<p className="text-primary font-bold">{fmt(produit.prix)}</p>
<span className={`badge ${produit.statut === 'Actif' ? 'badge-success' : 'badge-error'}`}>
  {produit.statut}
</span>
```

---

## 📌 12 – getPrixProduit

Récupère le prix d'un produit selon le niveau de prix ou le tiers.

```javascript
export const getPrixProduit = async (produitId, niveau = 1) => {
  const produit = await get(`/products/${produitId}`);

  const prixMap = {
    1: parseFloat(produit.price        || 0),
    2: parseFloat(produit.price_level2 || produit.price || 0),
    3: parseFloat(produit.price_level3 || produit.price || 0),
  };

  return {
    produitId,
    niveau,
    prix:    prixMap[niveau] || prixMap[1],
    tauxTVA: parseFloat(produit.tva_tx || 0),
    prixTTC: (prixMap[niveau] || prixMap[1]) * (1 + parseFloat(produit.tva_tx || 0) / 100),
  };
};
```

**Utilisation**
```javascript
const prix = await getPrixProduit(15, 1);
console.log(prix.prix);    // → 100
console.log(prix.prixTTC); // → 120 (si TVA 20%)

// Quand on sélectionne un produit dans le formulaire
const onSelectProduit = async (produitId) => {
  const info = await getPrixProduit(produitId);
  setForm(prev => ({
    ...prev,
    produitId,
    prixUnitaire: info.prix,
    tauxTVA:      info.tauxTVA,
  }));
};
```

---

---

## 📌 13 – getTiers

Récupère la liste des tiers (clients / fournisseurs) depuis Dolibarr.

```javascript
// src/back/services/tiersService.js
import { get } from './api';

export const getTiers = async (params = {}) => {
  return await get('/thirdparties', {
    limit:     params.limit || 200,
    sortfield: 't.nom',
    sortorder: 'ASC',
    ...params,
  });
};

// Seulement les clients (mode=1) ou fournisseurs (mode=2)
export const getClients = async () => {
  return await get('/thirdparties', {
    limit:     500,
    mode:      1,
    sortfield: 't.nom',
    sortorder: 'ASC',
  });
};

export const getFournisseurs = async () => {
  return await get('/thirdparties', {
    limit:     500,
    mode:      2,
    sortfield: 't.nom',
    sortorder: 'ASC',
  });
};
```

**Utilisation**
```javascript
const clients      = await getClients();
const fournisseurs = await getFournisseurs();

// Select client dans formulaire
<select name="tiersId" onChange={handleChange}>
  <option value="">-- Choisir un client --</option>
  {clients.map(c => (
    <option key={c.id} value={c.id}>
      {c.name}
    </option>
  ))}
</select>
```

---

## 📌 14 – getTiersById

Récupère le détail complet d'un tiers (client).

```javascript
export const getTiersById = async (id) => {
  return await get(`/thirdparties/${id}`);
};

// Extraire les infos utiles
const extraireTiers = (t) => ({
  id:         t.id,
  nom:        t.name,
  codeClient: t.code_client,
  email:      t.email,
  telephone:  t.phone,
  adresse:    t.address,
  ville:      t.town,
  pays:       t.country,
  remise:     parseFloat(t.remise_percent || 0),
  actif:      t.status === '1',
});
```

**Utilisation**
```javascript
const raw    = await getTiersById(42);
const client = extraireTiers(raw);

// Affichage fiche client
<div className="card bg-base-200 p-4">
  <h2 className="font-bold text-xl">{client.nom}</h2>
  <p>📧 {client.email}</p>
  <p>📞 {client.telephone}</p>
  <p>📍 {client.adresse}, {client.ville}</p>
  <p>💰 Remise : <span className="badge badge-warning">{client.remise}%</span></p>
</div>
```

---

---

## 📌 15 – getCommandes

Récupère la liste des commandes clients depuis Dolibarr.

```javascript
// src/back/services/commandeService.js
import { get } from './api';

export const getCommandes = async (params = {}) => {
  return await get('/orders', {
    limit:     params.limit     || 100,
    sortfield: params.sortby    || 't.rowid',
    sortorder: params.sortorder || 'DESC',
    ...params,
  });
};

// Par statut : 0=brouillon, 1=validée, 2=expédiée, 3=annulée
export const getCommandesByStatut = async (statut) => {
  return await get('/orders', {
    limit:      200,
    sortfield:  't.rowid',
    sortorder:  'DESC',
    sqlfilters: `(t.fk_statut:=:${statut})`,
  });
};
```

**Utilisation**
```javascript
// Toutes les commandes
const commandes = await getCommandes();

// Commandes validées
const validees = await getCommandesByStatut(1);

// Total de toutes les commandes
const totalCmds = calcTotal(commandes, 'total_ttc');
```

---

## 📌 16 – createCommande

Crée une nouvelle commande client dans Dolibarr.

```javascript
import { post } from './api';

export const createCommande = async (data) => {
  const payload = {
    socid:         data.tiersId,
    date:          data.date || Math.floor(Date.now() / 1000),
    note_publique: data.note || '',
    lines: (data.lignes || []).map(l => ({
      fk_product:     l.produitId || null,
      desc:           l.description,
      subprice:       l.prixUnitaire,
      qty:            l.quantite,
      remise_percent: l.remisePct || 0,
      tva_tx:         l.tauxTVA  || 20,
    })),
  };

  return await post('/orders', payload);
};
```

**Utilisation**
```javascript
const cmd = await createCommande({
  tiersId: 42,
  lignes: [
    {
      produitId:    15,
      description:  'Laptop Pro',
      prixUnitaire: 1200,
      quantite:     2,
      remisePct:    10,
    },
  ],
});

showToast(`Commande ${cmd.ref} créée !`);
navigate(`/admin/commandes/${cmd.id}`);
```

---

## 📌 17 – validerCommande

Valide une commande brouillon et optionnellement la convertit en facture.

```javascript
import { post } from './api';

// Valider la commande (statut 0 → 1)
export const validerCommande = async (commandeId) => {
  return await post(`/orders/${commandeId}/validate`, {});
};

// Convertir une commande validée en facture
export const commandeVersFacture = async (commandeId) => {
  return await post(`/orders/${commandeId}/generateInvoice`, {});
};
```

**Utilisation**
```javascript
// Valider
await validerCommande(cmdId);
showToast('Commande validée !');

// Convertir en facture
const facture = await commandeVersFacture(cmdId);
showToast(`Facture ${facture.ref} générée !`);
navigate(`/admin/factures/${facture.id}`);
```

---

---

## 📌 18 – getPaiements

Récupère les paiements liés à une facture.

```javascript
// src/back/services/paiementService.js
import { get } from './api';

// Paiements d'une facture spécifique
export const getPaiementsFacture = async (factureId) => {
  return await get(`/invoices/${factureId}/payments`);
};

// Tous les paiements
export const getAllPaiements = async (params = {}) => {
  return await get('/payments', {
    limit:     100,
    sortfield: 't.rowid',
    sortorder: 'DESC',
    ...params,
  });
};

// Calcul du montant total payé
const calcMontantPaye = (paiements = []) =>
  paiements.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);
```

**Utilisation**
```javascript
const paiements  = await getPaiementsFacture(factureId);
const totalPaye  = calcMontantPaye(paiements);
const resteADoit = facture.total_ttc - totalPaye;

// Affichage
<div className="flex gap-4">
  <div className="stat">
    <div className="stat-title">Payé</div>
    <div className="stat-value text-success">{fmt(totalPaye)}</div>
  </div>
  <div className="stat">
    <div className="stat-title">Reste dû</div>
    <div className="stat-value text-error">{fmt(resteADoit)}</div>
  </div>
</div>
```

---

## 📌 19 – ajouterPaiement

Enregistre un paiement sur une facture dans Dolibarr.

```javascript
import { post } from './api';

export const ajouterPaiement = async (factureId, data) => {
  // Modes : ESP=Espèces, CB=Carte, CHQ=Chèque, VIR=Virement
  const payload = {
    factureid:    factureId,
    datepaye:     data.date    || Math.floor(Date.now() / 1000),
    amount:       data.montant,
    paiementcode: data.mode    || 'ESP',
    num_paiement: data.reference || '',
    note:         data.note    || '',
    fk_account:   data.compteId || 1,
  };

  return await post(`/invoices/${factureId}/payments`, payload);
};
```

**Utilisation**
```javascript
// Enregistrer un paiement en espèces
await ajouterPaiement(factureId, {
  montant:   500,
  mode:      'ESP',
  date:      Math.floor(Date.now() / 1000),
  note:      'Acompte reçu',
});

showToast('Paiement enregistré !');
await loadData(); // recharger la facture
```

---

---

## 📌 20 – getStockProduit

Récupère le stock réel d'un produit depuis Dolibarr.

```javascript
// src/back/services/stockService.js
import { get } from './api';

export const getStockProduit = async (produitId) => {
  const produit = await get(`/products/${produitId}`);
  return {
    produitId,
    label:       produit.label,
    stockReel:   parseFloat(produit.stock_reel              || 0),
    stockAlerte: parseFloat(produit.seuil_stock_alerte      || 0),
    enAlerte:    parseFloat(produit.stock_reel || 0)
                 <= parseFloat(produit.seuil_stock_alerte   || 0),
  };
};

// Stock de plusieurs produits en parallèle
export const getStocksMultiples = async (ids = []) => {
  return await Promise.all(ids.map(id => getStockProduit(id)));
};
```

**Utilisation**
```javascript
const stock = await getStockProduit(15);
console.log(stock.stockReel);  // → 42
console.log(stock.enAlerte);   // → false

// Badge de stock
<span className={`badge ${stock.enAlerte ? 'badge-error' : 'badge-success'}`}>
  {stock.stockReel} unités {stock.enAlerte ? '⚠️ Stock bas' : ''}
</span>

// Plusieurs produits
const stocks  = await getStocksMultiples([15, 16, 17]);
const alertes = stocks.filter(s => s.enAlerte);
```

---

## 📌 21 – getMouvementsStock

Récupère l'historique des mouvements de stock d'un produit.

```javascript
export const getMouvementsStock = async (produitId, params = {}) => {
  return await get('/stockmovements', {
    limit:      100,
    sortfield:  't.datem',
    sortorder:  'DESC',
    fk_product: produitId,
    ...params,
  });
};

// Enrichir les mouvements
const enrichirMouvements = (mvts = []) =>
  mvts.map(m => ({
    ...m,
    typeLabel:  m.type === '1' ? 'Entrée' : 'Sortie',
    signe:      m.type === '1' ? '+' : '-',
    classBadge: m.type === '1' ? 'badge-success' : 'badge-error',
    dateFormat: formatDate(m.datem),
  }));
```

**Utilisation**
```javascript
const mvts     = await getMouvementsStock(15);
const enrichis = enrichirMouvements(mvts);

// Tableau JSX
{enrichis.map(m => (
  <tr key={m.id}>
    <td>{m.dateFormat}</td>
    <td>
      <span className={`badge ${m.classBadge}`}>{m.typeLabel}</span>
    </td>
    <td className={m.signe === '+' ? 'text-success' : 'text-error'}>
      {m.signe}{m.value}
    </td>
    <td>{m.label}</td>
  </tr>
))}
```

---

---

## 📌 22 – getProformas

Récupère la liste des devis/proformas depuis Dolibarr.

```javascript
// src/back/services/proformaService.js
import { get } from './api';

export const getProformas = async (params = {}) => {
  return await get('/proposals', {
    limit:     params.limit     || 100,
    sortfield: params.sortby    || 't.rowid',
    sortorder: params.sortorder || 'DESC',
    ...params,
  });
};

// Statuts : 0=brouillon, 1=validé, 2=signé, 3=refusé, 4=expiré
export const getProformasByStatut = async (statut) => {
  return await get('/proposals', {
    limit:      200,
    sqlfilters: `(t.fk_statut:=:${statut})`,
  });
};
```

**Utilisation**
```javascript
const devis   = await getProformas();
const valides = await getProformasByStatut(1);

// KPI : taux de conversion
const total    = devis.length;
const signes   = devis.filter(d => d.statut === '2').length;
const tauxConv = calcPourcentage(signes, total);
```

---

## 📌 23 – convertirProformaFacture

Convertit un devis/proforma en facture dans Dolibarr.

```javascript
import { post } from './api';

export const convertirProformaFacture = async (proformaId) => {
  return await post(`/proposals/${proformaId}/createOrder`, {});
};

// Directement en facture
export const proformaVersFacture = async (proformaId) => {
  return await post(`/proposals/${proformaId}/createInvoice`, {});
};
```

**Utilisation**
```javascript
// Bouton "Convertir en facture"
<button
  className="btn btn-primary btn-sm"
  onClick={async () => {
    const facture = await proformaVersFacture(item.id);
    showToast(`Facture ${facture.ref} créée !`);
    navigate(`/admin/factures/${facture.id}`);
  }}
>
  Convertir → Facture
</button>
```

---

---

## 📌 24 – getCategories

Récupère les catégories de produits ou de tiers depuis Dolibarr.

```javascript
// src/back/services/categorieService.js
import { get } from './api';

// type: 0=produits, 1=fournisseurs, 2=clients, 3=membres
export const getCategories = async (type = 0) => {
  return await get('/categories', {
    limit:     200,
    type,
    sortfield: 't.label',
    sortorder: 'ASC',
  });
};

// Produits d'une catégorie spécifique
export const getProduitsByCategorie = async (categorieId) => {
  return await get(`/categories/${categorieId}/objects`, {
    type: 'product',
  });
};
```

**Utilisation**
```javascript
const categories = await getCategories(0); // catégories produits

// Filtre par catégorie
const [categorie, setCategorie] = useState('');

const filtered = categorie
  ? produits.filter(p => p.fk_category === categorie)
  : produits;

// Select
<select onChange={e => setCategorie(e.target.value)}>
  <option value="">Toutes catégories</option>
  {categories.map(c => (
    <option key={c.id} value={c.id}>{c.label}</option>
  ))}
</select>
```

---

## 📌 25 – getContactsTiers

Récupère les contacts associés à un tiers (client/fournisseur).

```javascript
export const getContactsTiers = async (tiersId) => {
  return await get(`/thirdparties/${tiersId}/contacts`);
};

// Extraire les contacts formatés
const extraireContacts = (contacts = []) =>
  contacts.map(c => ({
    id:         c.id,
    nomComplet: `${c.firstname || ''} ${c.lastname || ''}`.trim(),
    poste:      c.poste,
    email:      c.email,
    telephone:  c.phone_pro || c.phone_mobile,
    role:       c.libelle,
  }));
```

**Utilisation**
```javascript
const rawContacts = await getContactsTiers(42);
const contacts    = extraireContacts(rawContacts);

// Affichage liste contacts
{contacts.map(c => (
  <div key={c.id} className="card card-compact bg-base-200 p-3">
    <p className="font-bold">{c.nomComplet}</p>
    <p className="text-sm opacity-70">{c.poste} — {c.role}</p>
    <p className="text-sm">📧 {c.email}</p>
    <p className="text-sm">📞 {c.telephone}</p>
  </div>
))}
```

---

---

## 📌 26 – statusFactureLabel

Convertit le code statut Dolibarr d'une facture en label lisible + badge couleur.

```javascript
const STATUS_FACTURE = {
  0: { label: 'Brouillon',  badge: 'badge-ghost',   icon: '📝' },
  1: { label: 'Validée',    badge: 'badge-info',    icon: '✅' },
  2: { label: 'Payée',      badge: 'badge-success', icon: '💰' },
  3: { label: 'Abandonnée', badge: 'badge-error',   icon: '❌' },
};

const statusFactureLabel = (statut) =>
  STATUS_FACTURE[statut]
  || { label: `Statut ${statut}`, badge: 'badge-neutral', icon: '?' };
```

**Utilisation**
```javascript
const s = statusFactureLabel(facture.statut);
// → { label: 'Validée', badge: 'badge-info', icon: '✅' }

// Dans le tableau
<span className={`badge ${s.badge}`}>
  {s.icon} {s.label}
</span>

// Pour un select de filtre
const options = Object.entries(STATUS_FACTURE).map(([val, info]) => ({
  value: val,
  label: `${info.icon} ${info.label}`,
}));
```

---

## 📌 27 – statusCommandeLabel

Convertit le statut Dolibarr d'une commande en label lisible + badge couleur.

```javascript
const STATUS_COMMANDE = {
  '-1': { label: 'Annulée',   badge: 'badge-error',   icon: '🚫' },
  0:    { label: 'Brouillon', badge: 'badge-ghost',   icon: '📝' },
  1:    { label: 'Validée',   badge: 'badge-info',    icon: '✅' },
  2:    { label: 'Expédiée',  badge: 'badge-warning', icon: '🚚' },
  3:    { label: 'Livrée',    badge: 'badge-success', icon: '📦' },
};

const statusCommandeLabel = (statut) =>
  STATUS_COMMANDE[String(statut)]
  || { label: `Statut ${statut}`, badge: 'badge-neutral', icon: '?' };
```

**Utilisation**
```javascript
const s = statusCommandeLabel(commande.statut);

<td>
  <span className={`badge ${s.badge}`}>
    {s.icon} {s.label}
  </span>
</td>

// Filtre rapide
const [filtreStatut, setFiltreStatut] = useState('all');
const filtrees = filtreStatut === 'all'
  ? commandes
  : commandes.filter(c => String(c.statut) === filtreStatut);
```

---

---

## 📌 28 – buildSqlFilter

Construit dynamiquement les sqlfilters pour l'API Dolibarr.

```javascript
// Construit un sqlfilter Dolibarr depuis un objet conditions
const buildSqlFilter = (conditions = {}) => {
  const parts = [];

  if (conditions.tiersId)
    parts.push(`(t.fk_soc:=:${conditions.tiersId})`);

  if (conditions.statut !== undefined && conditions.statut !== '')
    parts.push(`(t.fk_statut:=:${conditions.statut})`);

  if (conditions.dateDebut)
    parts.push(`(t.date_creation:>=:${conditions.dateDebut})`);

  if (conditions.dateFin)
    parts.push(`(t.date_creation:<=:${conditions.dateFin})`);

  if (conditions.search)
    parts.push(`(t.ref:like:'%${conditions.search}%')`);

  if (conditions.produitId)
    parts.push(`(t.fk_product:=:${conditions.produitId})`);

  return parts.join(' AND ');
};
```

**Utilisation**
```javascript
// Factures d'un client entre deux dates
const sqlfilters = buildSqlFilter({
  tiersId:   42,
  statut:    1,
  dateDebut: 1700000000,
  dateFin:   1750000000,
});

const factures = await get('/invoices', { sqlfilters, limit: 200 });

// Juste par recherche
const filtre  = buildSqlFilter({ search: 'FA2025' });
const results = await get('/invoices', { sqlfilters: filtre });
```

---

---

## 📌 29 – calcTotalLignes

Calcule les totaux HT, TVA, TTC d'un ensemble de lignes de facture/commande.

```javascript
const calcTotalLignes = (lignes = [], remiseGlobalePct = 0) => {
  const totalHT = lignes.reduce((sum, l) => {
    const brut = (l.subprice || l.prix || 0) * (l.qty || l.quantite || 1);
    const net  = brut * (1 - (l.remise_percent || l.remisePct || 0) / 100);
    return sum + net;
  }, 0);

  const apresRemiseGlobale = totalHT * (1 - remiseGlobalePct / 100);

  const totalTVA = lignes.reduce((sum, l) => {
    const brut = (l.subprice || l.prix || 0) * (l.qty || l.quantite || 1);
    const net  = brut * (1 - (l.remise_percent || l.remisePct || 0) / 100);
    const tva  = net * ((l.tva_tx || l.tauxTVA || 0) / 100);
    return sum + tva;
  }, 0);

  return {
    totalHT:              parseFloat(totalHT.toFixed(2)),
    remiseGlobalePct,
    montantRemiseGlobale: parseFloat((totalHT - apresRemiseGlobale).toFixed(2)),
    netHT:                parseFloat(apresRemiseGlobale.toFixed(2)),
    totalTVA:             parseFloat(totalTVA.toFixed(2)),
    totalTTC:             parseFloat((apresRemiseGlobale + totalTVA).toFixed(2)),
  };
};
```

**Utilisation**
```javascript
const lignes = [
  { subprice: 100, qty: 2, remise_percent: 10, tva_tx: 20 },
  { subprice: 50,  qty: 1, remise_percent: 0,  tva_tx: 20 },
];

const totaux = calcTotalLignes(lignes, 5);
// → { totalHT:230, remiseGlobalePct:5, netHT:218.5,
//     totalTVA:44, totalTTC:262.5, ... }

// Affichage récapitulatif
<div className="space-y-1 text-right">
  <p>Sous-total HT : <strong>{fmt(totaux.totalHT)}</strong></p>
  <p className="text-error">
    Remise globale ({totaux.remiseGlobalePct}%) : - {fmt(totaux.montantRemiseGlobale)}
  </p>
  <p>Net HT : <strong>{fmt(totaux.netHT)}</strong></p>
  <p>TVA : {fmt(totaux.totalTVA)}</p>
  <p className="text-primary text-xl font-bold">
    Total TTC : {fmt(totaux.totalTTC)}
  </p>
</div>
```

---

## 📌 30 – calcTVA

Calcule la TVA sur un montant HT ou extrait le HT depuis un TTC, avec ventilation multi-taux.

```javascript
// HT → TVA → TTC
const calcTVA = (montantHT, tauxTVA = 20) => {
  const tva = montantHT * (tauxTVA / 100);
  return {
    montantHT:  parseFloat(montantHT.toFixed(2)),
    tauxTVA,
    montantTVA: parseFloat(tva.toFixed(2)),
    montantTTC: parseFloat((montantHT + tva).toFixed(2)),
  };
};

// TTC → HT (on extrait le HT depuis un prix TTC)
const extraireHT = (montantTTC, tauxTVA = 20) => {
  const ht  = montantTTC / (1 + tauxTVA / 100);
  const tva = montantTTC - ht;
  return {
    montantTTC: parseFloat(montantTTC.toFixed(2)),
    tauxTVA,
    montantHT:  parseFloat(ht.toFixed(2)),
    montantTVA: parseFloat(tva.toFixed(2)),
  };
};

// Ventilation TVA par taux (pour récapitulatif facture)
const ventilerTVA = (lignes = []) => {
  const groupes = {};
  lignes.forEach(l => {
    const taux = l.tva_tx || 0;
    if (!groupes[taux]) groupes[taux] = { base: 0, tva: 0 };
    groupes[taux].base += l.total_ht  || 0;
    groupes[taux].tva  += l.total_tva || 0;
  });
  return groupes;
};
```

**Utilisation**
```javascript
calcTVA(1000, 20);
// → { montantHT: 1000, tauxTVA: 20, montantTVA: 200, montantTTC: 1200 }

extraireHT(1200, 20);
// → { montantTTC: 1200, montantHT: 1000, montantTVA: 200 }

// Ventilation pour récapitulatif facture
const ventil = ventilerTVA(lignes);
{Object.entries(ventil).map(([taux, vals]) => (
  <tr key={taux}>
    <td>TVA {taux}%</td>
    <td>Base HT : {fmt(vals.base)}</td>
    <td>TVA : {fmt(vals.tva)}</td>
  </tr>
))}
```

---

---

## 📌 31 – createAvecRemise + date_limite

> **Règle métier** : La fonction `createAvecRemise` permet de créer une facture/commande avec remise.
> **Mais** — si la date actuelle dépasse le `date_limite` configuré, la remise est **automatiquement bloquée** et la création échoue (ou est créée sans remise selon le mode choisi).

### Pourquoi ce comportement ?

- Eviter les abus : un commercial ne peut plus accorder une remise sur une commande datant d'avant une période autorisée.
- Contrôle temporel : les remises ont une durée de validité (promotions, fins de mois, campagnes...).
- Sécurité : toute tentative après `date_limite` est refusée ou loguée.

### Fonction complète

```javascript
// src/back/services/remiseService.js
import { post } from './api';

/**
 * Crée une facture avec remise UNIQUEMENT si on est avant le date_limite.
 * Après le date_limite → la remise est refusée (erreur ou mode dégradé).
 *
 * @param {object} data        - Données de la facture
 * @param {number} dateLimite  - Timestamp Unix (secondes) de la date limite
 * @param {string} mode        - 'strict' = erreur | 'degrade' = crée sans remise
 */
export const createAvecRemise = async (data, dateLimite, mode = 'strict') => {
  const maintenant = Math.floor(Date.now() / 1000); // timestamp Unix actuel (secondes)

  // ⛔ Vérification date_limite
  if (maintenant > dateLimite) {
    const dateStr = new Date(dateLimite * 1000).toLocaleDateString('fr-FR');

    if (mode === 'strict') {
      // Refus total
      throw new Error(
        `❌ Date limite dépassée (${dateStr}). La remise ne peut plus être appliquée.`
      );
    }

    if (mode === 'degrade') {
      // Créer sans remise (remise forcée à 0)
      console.warn(`⚠️ date_limite dépassé (${dateStr}). Création sans remise.`);
      const lignesSansRemise = (data.lignes || []).map(l => ({
        ...l,
        remisePct: 0,
        remise_percent: 0,
      }));
      return await _createFacture({ ...data, lignes: lignesSansRemise, remiseGlobale: 0 });
    }
  }

  // ✅ Dans les délais → créer normalement avec remise
  return await _createFacture(data);
};

// Fonction interne de création
const _createFacture = async (data) => {
  const payload = {
    socid:         data.tiersId,
    type:          0,
    date:          data.date || Math.floor(Date.now() / 1000),
    note_publique: data.note || '',
    lines: (data.lignes || []).map(l => ({
      fk_product:     l.produitId    || null,
      desc:           l.description,
      subprice:       l.prixUnitaire,
      qty:            l.quantite,
      remise_percent: l.remisePct    || 0,
      tva_tx:         l.tauxTVA     || 20,
    })),
  };
  return await post('/invoices', payload);
};
```

### Vérifier si la remise est encore valide (côté UI)

```javascript
// Vérification simple à afficher dans l'interface
const isRemiseValide = (dateLimite) => {
  const maintenant = Math.floor(Date.now() / 1000);
  return maintenant <= dateLimite;
};

// Jours restants avant expiration
const joursRestants = (dateLimite) => {
  const maintenant = Math.floor(Date.now() / 1000);
  const diff = dateLimite - maintenant;
  if (diff <= 0) return 0;
  return Math.ceil(diff / 86400); // 86400 = secondes dans un jour
};
```

### Utilisation dans la page

```javascript
import { createAvecRemise } from '../services/remiseService';

// date_limite = 31 juillet 2025 à minuit (timestamp Unix)
const DATE_LIMITE_REMISE = 1753920000; // → adapte selon ton cas

const handleSubmit = async (e) => {
  e.preventDefault();
  try {
    const facture = await createAvecRemise(form, DATE_LIMITE_REMISE, 'strict');
    showToast(`Facture ${facture.ref} créée avec remise !`);
    navigate(`/admin/factures/${facture.id}`);
  } catch (err) {
    // Ici : err.message contient "Date limite dépassée..."
    showToast(err.message, 'error');
  }
};
```

### Affichage de l'alerte dans l'UI

```jsx
// Afficher un bandeau selon l'état de la date_limite
const DATE_LIMITE = 1753920000; // timestamp Unix

const valide  = isRemiseValide(DATE_LIMITE);
const jours   = joursRestants(DATE_LIMITE);
const dateStr = new Date(DATE_LIMITE * 1000).toLocaleDateString('fr-FR');

{/* Bandeau d'état */}
{valide ? (
  <div className="alert alert-success shadow-sm mb-4">
    <span>
      ✅ Remise active — expire le <strong>{dateStr}</strong>
      {jours > 0 && <> ({jours} jour{jours > 1 ? 's' : ''} restant{jours > 1 ? 's' : ''})</>}
    </span>
  </div>
) : (
  <div className="alert alert-error shadow-sm mb-4">
    <span>
      ⛔ Remise expirée depuis le <strong>{dateStr}</strong>.
      La création avec remise est <strong>désactivée</strong>.
    </span>
  </div>
)}

{/* Bouton désactivé si date_limite dépassé */}
<button
  className="btn btn-primary"
  disabled={!valide}
  onClick={handleSubmit}
>
  {valide ? '💰 Créer avec remise' : '🔒 Remise expirée'}
</button>
```

### Modes disponibles

| Mode | Comportement après `date_limite` |
|---|---|
| `'strict'` | Lance une **erreur** → la création est **refusée** |
| `'degrade'` | **Crée sans remise** (remise forcée à 0%) |

### Convertir une date lisible en timestamp Unix

```javascript
// "2025-07-31" → timestamp Unix (secondes)
const dateToTimestamp = (dateStr) =>
  Math.floor(new Date(dateStr).getTime() / 1000);

dateToTimestamp('2025-07-31'); // → 1753920000

// Timestamp Unix → date lisible
const timestampToStr = (ts) =>
  new Date(ts * 1000).toLocaleDateString('fr-FR');

timestampToStr(1753920000); // → "31/07/2025"
```

---

## 📌 32 – listePaiementsParFacture

> Charge toutes les factures puis, pour chacune, récupère et liste ses paiements.
> Utile pour avoir une vue globale « **facture → paiements** » avec le reste dû calculé.

### Service

```javascript
// src/back/services/paiementService.js
import { get } from './api';

// Paiements d'UNE facture
export const getPaiementsFacture = async (factureId) => {
  return await get(`/invoices/${factureId}/payments`);
};

// Toutes les factures + leurs paiements
export const getFacturesAvecPaiements = async () => {
  const factures = await get('/invoices', {
    limit:     200,
    sortfield: 't.rowid',
    sortorder: 'DESC',
  });

  // Pour chaque facture, charger ses paiements en parallèle
  const enrichies = await Promise.all(
    factures.map(async (f) => {
      const paiements   = await getPaiementsFacture(f.id);
      const totalPaye   = paiements.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);
      const totalTTC    = parseFloat(f.total_ttc || 0);
      const resteADoit  = totalTTC - totalPaye;

      return {
        ...f,
        paiements,
        nbPaiements:  paiements.length,
        totalPaye:    parseFloat(totalPaye.toFixed(2)),
        resteADoit:   parseFloat(resteADoit.toFixed(2)),
        soldee:       resteADoit <= 0,
      };
    })
  );

  return enrichies;
};
```

### Hook dans la page

```javascript
// Dans la page ListePaiementsPage.jsx
import { useState, useEffect } from 'react';
import { getFacturesAvecPaiements } from '../services/paiementService';

export default function ListePaiementsPage() {
  const [factures, setFactures] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [ouvert, setOuvert]     = useState(null); // id de la facture dépliée

  useEffect(() => {
    getFacturesAvecPaiements()
      .then(setFactures)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex justify-center items-center h-80">
      <span className="loading loading-spinner loading-lg text-primary"></span>
    </div>
  );

  return (
    <div className="p-6 space-y-4">
      <h1 className="text-3xl font-bold">Paiements par facture</h1>
      <div className="overflow-x-auto rounded-box border border-base-300 bg-base-100 shadow">
        <table className="table table-zebra w-full">
          <thead>
            <tr>
              <th></th>
              <th>Référence</th>
              <th>Client</th>
              <th>Total TTC</th>
              <th>Payé</th>
              <th>Reste dû</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            {factures.map((f) => (
              <>
                {/* Ligne facture */}
                <tr
                  key={f.id}
                  className="hover cursor-pointer"
                  onClick={() => setOuvert(ouvert === f.id ? null : f.id)}
                >
                  <td>{ouvert === f.id ? '▼' : '▶'}</td>
                  <td className="font-mono font-bold">{f.ref}</td>
                  <td>{f.socid}</td>
                  <td>{fmt(f.total_ttc)}</td>
                  <td className="text-success font-semibold">{fmt(f.totalPaye)}</td>
                  <td className={f.resteADoit > 0 ? 'text-error font-semibold' : 'text-success'}>
                    {fmt(f.resteADoit)}
                  </td>
                  <td>
                    <span className={`badge ${
                      f.soldee ? 'badge-success' : 'badge-warning'
                    }`}>
                      {f.soldee ? '✅ Soldée' : '⏳ Partiel'}
                    </span>
                  </td>
                </tr>

                {/* Sous-tableau paiements (déplié au clic) */}
                {ouvert === f.id && (
                  <tr key={`pmt-${f.id}`}>
                    <td colSpan={7} className="bg-base-200 p-0">
                      {f.paiements.length === 0 ? (
                        <p className="text-center py-3 opacity-50 italic">
                          Aucun paiement enregistré
                        </p>
                      ) : (
                        <table className="table table-sm w-full">
                          <thead>
                            <tr className="text-xs opacity-60">
                              <th>#</th>
                              <th>Date</th>
                              <th>Mode</th>
                              <th>Réf. paiement</th>
                              <th>Montant</th>
                              <th>Note</th>
                            </tr>
                          </thead>
                          <tbody>
                            {f.paiements.map((p, i) => (
                              <tr key={p.id}>
                                <td className="opacity-40">{i + 1}</td>
                                <td>{formatDate(p.datepaye)}</td>
                                <td>
                                  <span className="badge badge-neutral badge-sm">
                                    {p.paiementcode || 'N/A'}
                                  </span>
                                </td>
                                <td className="font-mono text-xs">{p.num_paiement || '—'}</td>
                                <td className="text-success font-semibold">
                                  {fmt(p.amount)}
                                </td>
                                <td className="text-xs opacity-60">{p.note || '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </td>
                  </tr>
                )}
              </>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

### KPI rapide en haut de page

```javascript
// Calculer les totaux globaux depuis factures enrichies
const totalFacture  = calcTotal(factures, 'total_ttc');
const totalPaye     = calcTotal(factures, 'totalPaye');
const totalRestant  = calcTotal(factures, 'resteADoit');
const nbSoldees     = factures.filter(f => f.soldee).length;
```

```jsx
<div className="stats stats-horizontal shadow w-full border border-base-300 mb-4">
  <div className="stat">
    <div className="stat-title">Total facturé</div>
    <div className="stat-value text-primary text-2xl">{fmt(totalFacture)}</div>
    <div className="stat-desc">{factures.length} factures</div>
  </div>
  <div className="stat">
    <div className="stat-title">Total payé</div>
    <div className="stat-value text-success text-2xl">{fmt(totalPaye)}</div>
    <div className="stat-desc">{nbSoldees} soldées</div>
  </div>
  <div className="stat">
    <div className="stat-title">Reste à encaisser</div>
    <div className="stat-value text-error text-2xl">{fmt(totalRestant)}</div>
    <div className="stat-desc">{factures.length - nbSoldees} en attente</div>
  </div>
</div>
```

### Route à ajouter dans App.jsx

```jsx
import ListePaiementsPage from './back/pages/ListePaiementsPage';

// Dans <Route path="/admin" ...>
<Route path="paiements-par-facture" element={<ListePaiementsPage />} />
// → URL : /admin/paiements-par-facture
```

---

## 💡 Sujets à ajouter prochainement

- [ ] `getAgendas` → Événements / agenda Dolibarr
- [ ] `getMembres` → Module membres / adhérents
- [ ] `getExpeditions` → Bons de livraison
- [ ] `getBonsCommande` → Bons de commande fournisseur
- [ ] `getCouponsRemise` → Codes promo / coupons
- [ ] `syncDolibarrLocal` → Synchronisation données offline
- [ ] `getStatsByPeriode` → Statistiques CA par mois/année
- [ ] `getDashboardKPI` → Agrégation KPI depuis plusieurs endpoints
