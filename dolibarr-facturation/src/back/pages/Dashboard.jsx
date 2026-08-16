import { useEffect, useState } from "react";
import { getMonthlyInvoiceSummary, getProductSalesSummary } from "../services/dashboardService";
import { getRemises } from "../services/discountRuleService";
import { getInvoicePayments, remboursement } from "../services/paymentService";

const formatMontant = (n) =>
  new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n || 0) + " Ar";

const formatMonthLabel = (monthKey) => {
  const [year, month] = monthKey.split("-");
  const date = new Date(Number(year), Number(month) - 1);

  return date.toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric",
  });
};

export default function Dashboard() {
  const [monthlyData, setMonthlyData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(null);
  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [les_avec_remises, setLes_avec_remises] = useState([]);
  const [montant , setMontant] = useState(0);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState(0);
  const [dateremboursement,setDateRemboursement] = useState({});



  console.log(selectedMonth);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    setError(null);

    try {

      let data = await getMonthlyInvoiceSummary();

        for(const month of data){

            for(const invoice of month.invoices){

                invoice.payments =
                    await getInvoicePayments(invoice.id);

            }

        }


        const productSales = await getProductSalesSummary();
        const data_avec_remises = await getRemises();


        setMonthlyData(data);
        setProducts(productSales);
        setLes_avec_remises(data_avec_remises);


        const total_avec_remise = data_avec_remises.reduce(
        (sum, item) => sum + item.montant,
        0
      )

      setMontant(total_avec_remise);
      
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const selected = monthlyData.find((m) => m.month === selectedMonth);


  function getRemiseByMonth(month) {

    return les_avec_remises
        .filter(item => item.created_at.startsWith(month))
        .reduce(
            (sum, item) => sum + Number(item.remise_montant),
            0
        );
}




function getRemiseParFacture(invoiceId) {

    // const remisesParFactures = getRemisesParInvoiceId(invoiceId);
    
        return (Array.isArray(les_avec_remises) ? les_avec_remises : [])
        .filter((r) => Number(r.invoice_id) === Number(invoiceId) )
        .reduce((acc, r) => acc + Number(r.remise_montant || 0), 0);

}



// function getRemiseParFacture(invoiceId) {

//     return les_avec_remises
//         .filter(item => item.created_at.startsWith(month))
//         .reduce(
//             (sum, item) => sum + Number(item.remise_montant),
//             0
//         );
// }

function getPaymentsByMonth(month) {

  const invoices = monthlyData
    .filter(m => m.month === month)
    .flatMap(m => m.invoices || []);

  return invoices.flatMap(inv =>
    inv.payments || []
  );

}




async function handleRemboursement(invoiceId) {
  const dateRemboursement = window.prompt("entrer date remboursement");
  if(!dateRemboursement) return;
  if (!window.confirm("supprimer")) return;

  try {
     await remboursement( invoiceId );
  } catch (error) {
    alert("Erreur lors de la suppression du paiement des fatures.");
    console.error(error);
  }
}
console.log(
  "MONTHLY DATA",
  JSON.stringify(monthlyData, null, 2)
);


async function handleAnnuler(invoiceId) {
  if (!window.confirm("supprimer")) return;

  try {
     await annulerRemboursement( invoiceId );
  } catch (error) {
    alert("Erreur lors de la suppression du paiement des fatures.");
    console.error(error);
  }
}
console.log(
  "MONTHLY DATA",
  JSON.stringify(monthlyData, null, 2)
);


function getMontantByMonth(month) {
    return les_avec_remises
        .filter(item => item.created_at.startsWith(month))
        .reduce(
            (sum, item) => sum + Number(item.montant),
            0
        );

}


  console.log(monthlyData);
  if (loading) {
    return (
      <div className="flex justify-center items-center h-80">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-error">
        <span>{error}</span>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">

      <h1 className="text-3xl font-bold">
        Dashboard des factures
      </h1>

      <div className="overflow-x-auto rounded-box border border-base-300 bg-base-100 shadow">

        <table className="table table-zebra">
          <thead>
            <tr>
              <th>Mois</th>
              <th>Total facturé</th>
              <th>Payé</th>
              {/* <th>Paiement</th> */}
              <th>Total encaissé</th>
              <th>Total CashBack</th>
              <th>Restant</th>
            </tr>
          </thead>

          <tbody>
            {monthlyData.map((m) => (
              <tr
                key={m.month}
                className={`cursor-pointer hover ${selectedMonth === m.month
                    ? "bg-primary text-primary-content"
                    : ""
                  }`}
                onClick={() =>
                  setSelectedMonth(
                    selectedMonth === m.month ? null : m.month
                  )
                }
              >
                <td>{formatMonthLabel(m.month)}</td>

                <td className="font-semibold">
                  {formatMontant(m.total)}
                </td>

                <td>
                  {formatMontant(m.paid)}
                </td>

                <td className="text-success font-semibold">
                {formatMontant(getMontantByMonth(m.month))}
              </td>

                <td>
                    {formatMontant(getRemiseByMonth(m.month))}
                </td>

                <td
                  className={
                    m.remain > 0
                      ? "text-error font-semibold"
                      : "text-success font-semibold"
                  }
                >
                  {formatMontant(m.remain)}
                </td>




              </tr>
            ))}
          </tbody>
        </table>
      </div>


      {selected && (
        <div className="card bg-base-100 shadow border border-base-300">

          <div className="card-body">

            <h2 className="card-title">
              Factures de {formatMonthLabel(selected.month)}
            </h2>

            <div className="overflow-x-auto">

              <table className="table table-zebra">
                <thead>
                  <tr>
                    <th>Référence</th>
                    <th>Client</th>
                    <th>Date</th>
                    <th>Total</th>
                    <th>Payé</th>
                    <th>CashBack</th>
                    <th>Restant</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {selected.invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td>{inv.ref} --- {inv.id}</td>

                      <td>{inv.thirdparty_name}</td>

                      <td>{inv.date}</td>

                      <td>{formatMontant(inv.total)}</td>

                      <td className="text-success font-semibold">
                        {formatMontant(inv.paid)}
                      </td>





                      {/* eto ovaina ka  */}


                      <td>
                        {formatMontant(getRemiseParFacture(inv.id))}

                        {/* {getRemiseByMonth} */}
                      </td>

                      <td
                        className={
                          inv.remain > 0
                            ? "text-error font-semibold"
                            : "text-success font-semibold"
                        }
                      >
                        {formatMontant(inv.remain)}
                      </td>
                      <td>
                        <input
                         type="date"
                          value={dateremboursement[inv.id] ||'' }
                          onChange={(e) => setDateRemboursement({... dateremboursement,[inv.id] : e.target.value })}
                         />
                        <button
                        className="btn btn-danger"
                        onClick={() => handleRemboursement(inv.id)}
                        >
                          Remboursement
                        </button>
                      </td>


                      <td>
                        <button
                        className="btn btn-danger"
                        onClick={() => handleAnnuler(inv.id)}
                        >
                          Annuler
                        </button>
                      </td>
                    </tr>

                    
                  ))}
                </tbody>

              </table>

            </div>

          </div>

        </div>
      )}


      <h2 className="text-xl font-bold mt-10 mb-3">
        Vente totale des produits
      </h2>

      <div className="overflow-x-auto rounded-box border bg-base-100">

        <table className="table table-zebra">

          <thead>
            <tr>
              <th>Référence</th>
              <th>Produit</th>
              <th>Quantité</th>
              <th>Total</th>
            </tr>
          </thead>


          <tbody>
            {products.map(p => (
              <tr
                key={p.id}
                className="cursor-pointer hover"
                onClick={() => setSelectedProduct(
                  selectedProduct?.id === p.id ? null : p
                )}
              >
                <td>{p.ref}</td>
                <td>{p.label}</td>
                <td>{p.qty}</td>
                <td>{formatMontant(p.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedProduct && (

        <div className="card bg-base-100 shadow mt-6">

          <div className="card-body">

            <h2 className="card-title">

              {selectedProduct.label}

            </h2>

            <table className="table table-zebra">

              <thead>

                <tr>
                  <th>Facture</th>
                  <th>Date</th>
                  <th>Qté</th>
                  <th>PU</th>
                  <th>Total</th>
                </tr>

              </thead>

              <tbody>

                {selectedProduct.details.map((d, i) => (

                  <tr key={i}>

                    <td>{d.invoice}</td>

                    <td>{d.date}</td>

                    <td>{d.qty}</td>

                    <td>{formatMontant(d.price)}</td>

                    <td>{formatMontant(d.total)}</td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        </div>

      )}

    </div>
  );
}