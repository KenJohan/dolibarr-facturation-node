const DOLIBARR_API_URL = process.env.REACT_APP_DOLIBARR_API_URL;
const API_KEY = process.env.REACT_APP_DOLIBARR_API_KEY; // régénérée, jamais en dur

const headers = { DOLAPIKEY: API_KEY, 'Content-Type': 'application/json' };

function toDolibarrDate(dateStr) {
  if (!dateStr) return null;
  const [d, m, y] = dateStr.split('/');
  return Math.floor(new Date(`${y}-${m}-${d}`).getTime() / 1000);
}

// "14,50%" ou "20%" -> 14.5 / 20
function parsePercent(str) {
  if (!str) return 0;
  return parseFloat(str.replace('%', '').replace(',', '.')) || 0;
}

async function getOrCreateThirdParty(codeClient, nomClient) {
  const res = await fetch(
    `${DOLIBARR_API_URL}/thirdparties?sqlfilters=(t.code_client:=:'${codeClient}')`,
    { headers }
  );
  const found = await res.json();
  if (found?.[0]?.id) return found[0].id;

  const created = await fetch(`${DOLIBARR_API_URL}/thirdparties`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ name: nomClient, code_client: codeClient, client: 1 }),
  });
  return await created.json();
}

async function getProductIdByRef(ref) {
  const res = await fetch(`${DOLIBARR_API_URL}/products?ref=${ref}`, { headers });
  const data = await res.json();
  return data?.[0]?.id;
}

// Importe les 3 fichiers : clients, factures, lignes
export async function importAll({ clients, factures, lignes }) {
  const report = [];

  // 1. Tiers
  const thirdPartyMap = {};
  for (const c of clients) {
    const id = await getOrCreateThirdParty(c.code_client, c.nom_client);
    thirdPartyMap[c.code_client] = id;
  }

  // 2. Factures + lignes associées
  for (const f of factures) {
    try {
      const socid = thirdPartyMap[f.code_client];
      if (!socid) throw new Error('Client introuvable/non créé');

      const invoiceRes = await fetch(`${DOLIBARR_API_URL}/invoices`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          ref: f.num_facture,
          socid,
          date: toDolibarrDate(f.date_facture),
          date_lim_reglement: toDolibarrDate(f.date_limite_reglement),
        }),
      });
      const invoiceId = await invoiceRes.json();

      const lignesFacture = lignes.filter((l) => l.num_facture === f.num_facture);
      for (const l of lignesFacture) {
        const fk_product = await getProductIdByRef(l.ref_produit);
        await fetch(`${DOLIBARR_API_URL}/invoices/${invoiceId}/lines`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            fk_product,
            desc: l.produit,
            qty: parseFloat(l.quantite),
            subprice: parseFloat(l.pu_hors_Taxe),
            tva_tx: parsePercent(l.taxe),
            remise_percent: parsePercent(l.remise) || 0,
          }),
        });
      }

      report.push({ ref: f.num_facture, status: 'success', invoiceId });
    } catch (err) {
      report.push({ ref: f.num_facture, status: 'error', message: err.message });
    }
  }

  return report;
}