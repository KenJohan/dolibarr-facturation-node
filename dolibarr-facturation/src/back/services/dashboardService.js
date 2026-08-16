import { get } from "./api";
import { dolibarrTimestampToDateOnly, dolibarrTimestampToISODate } from "./dolibarrDate";

/**
 * Récupère toutes les factures (avec pagination si nécessaire)
 */
async function getAllInvoices() {
  const limit = 1000;
  let page = 0;
  let all = [];
  while (true) {
    const batch = await get(
      `/invoices?limit=${limit}&page=${page}&sortfield=t.datef&sortorder=ASC`
    );
    const list = Array.isArray(batch) ? batch : batch?.data;

    if (!list || list.length === 0) break;

    all = all.concat(list);

    if (list.length < limit) break;
    page++;
  }

  if (all.length > 0) {
    console.log("🔍 Exemple de facture brute reçue :", all[0]);
  }
  return all;
}



/**
 * Normalise une facture pour extraire mois, total, payé, restant
 */
function normalizeInvoice(inv) {
  const rawDate = inv.date || inv.date_facture || inv.datef;

  let dateStr = null;

  if (typeof rawDate === "number") {
    dateStr = dolibarrTimestampToISODate(rawDate);
  } else if (typeof rawDate === "string") {
    if (/^\d+$/.test(rawDate)) {
      // timestamp sous forme de chaîne
      dateStr = dolibarrTimestampToISODate(Number(rawDate));
    } else {
      // déjà au format YYYY-MM-DD
      dateStr = rawDate;
    }
  }

  const total = Number(inv.total_ttc ?? 0);

  let remain;
  if (inv.remaintopay !== undefined) {
    remain = Number(inv.remaintopay);
  } else if (inv.paye === 1 || inv.paye === "1") {
    remain = 0;
  } else if (inv.paye === 0 || inv.paye === "0") {
    remain = total;
  } else {
    remain = total;
  }

  const paid = total - remain;

  return {
    id: inv.id,
    ref: inv.ref,
    thirdparty_name:
      inv.name
      || inv.thirdparty?.name
      || "",
    date: dateStr,
    month: dateStr ? dateStr.slice(0, 7) : null,
    total,
    paid,
    remain,
    status: inv.status,
    paye: inv.paye,
  };
}






/**
 * Regroupe les factures par mois avec les totaux
 */
export async function getMonthlyInvoiceSummary() {
  const rawInvoices = await getAllInvoices();
  // const invoices = rawInvoices.map(normalizeInvoice).filter((inv) => inv.month);
  const invoices = await Promise.all(
    rawInvoices
    .map(async(inv)=>{
        const invoice = normalizeInvoice(inv);
        if(inv.socid){
            invoice.thirdparty_name =
                await getThirdpartyName(
                    inv.socid
                );
        }
        return invoice;
    })
);


const filteredInvoices =
    invoices.filter(
        inv=>inv.month
    );

  const monthlyMap = {};

  // for (const inv of invoices) {
  for (const inv of filteredInvoices) {
    if (!monthlyMap[inv.month]) {
      monthlyMap[inv.month] = {
        month: inv.month,
        total: 0,
        paid: 0,
        remain: 0,
        invoices: [],
      };
    }

    monthlyMap[inv.month].total += inv.total;
    monthlyMap[inv.month].paid += inv.paid;
    monthlyMap[inv.month].remain += inv.remain;
    monthlyMap[inv.month].invoices.push(inv);
  }

  return Object.values(monthlyMap).sort((a, b) => a.month.localeCompare(b.month));
}


export async function getProductSalesSummary() {
  const invoices = await getAllInvoices();

  const details = await Promise.all(
    invoices.map(inv => get(`/invoices/${inv.id}`))
  );

  const products = {};

  for (const invoice of details) {

    const invoiceDate =
    typeof invoice.date === "number"
      ? dolibarrTimestampToDateOnly(invoice.date)
          .toLocaleDateString("fr-FR", { timeZone: "UTC" }) // ⚠️ forcer UTC ici aussi
      : invoice.date;

    for (const line of invoice.lines || []) {

      const key = line.fk_product || line.product_ref;

      if (!products[key]) {
        products[key] = {
          id: key,
          ref: line.product_ref,
          label: line.product_label,
          qty: 0,
          total: 0,
          details: []
        };
      }

      const qty = Number(line.qty);
      const total = Number(line.total_ttc);

      products[key].qty += qty;
      products[key].total += total;

      products[key].details.push({
        invoice: invoice.ref,
        client: invoice.thirdparty_name || "",
        date: invoiceDate,
        qty,
        price: Number(line.subprice),
        total
      });
    }
  }

  return Object.values(products).sort((a, b) => b.total - a.total);
}




async function getThirdpartyName(id){

    if(!id)
        return "";

    try{

        const tp = await get(
            `/thirdparties/${id}`
        );

        return tp.name || "";

    }
    catch(error){

        console.error(
            "Erreur récupération client",
            error
        );

        return "";

    }

}