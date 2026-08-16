import {
  ArrowLeft,
  Calendar,
  FileText
} from "lucide-react";
import { useEffect, useState } from "react";

import {
  Link,
  useNavigate
} from "react-router-dom";

import { getInvoices } from "../../back/services/invoiceService";
import { getInvoicePayments, supprimerPaiementEtSuivants } from "../../back/services/paymentService";


const formatMontant = (n) =>
  new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n || 0) + " Ar";


const formatMoney = (n) =>
  new Intl.NumberFormat("fr-FR").format(Number(n)) + " Ar";

const formatDate = (timestamp) => {
  if (!timestamp) return "";

  return new Date(timestamp * 1000)
    .toLocaleDateString("fr-FR");
};

export default function InvoicesPage() {

  const navigate = useNavigate();

  const [loading,setLoading] = useState(true);
  const [invoices,setInvoices] = useState([]);
  const [paiements, setPaiements] = useState([]);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  useEffect(()=>{

    load();

  },[]);

  async function load(){

    const client = JSON.parse(
      localStorage.getItem("front_client")
    );

    if(!client){

      navigate("/front/login");

      return;
    }

    const data = await getInvoices();

    // const data_paiements = get

    setInvoices(data);

    setLoading(false);

  }


async function handleAfficher(invoiceOrId) {
  const invoice = typeof invoiceOrId === "object"
    ? invoiceOrId
    : invoices.find(inv => String(inv.id) === String(invoiceOrId));

  setSelectedInvoice(invoice);

  const data_paiements = await getInvoicePayments(invoice.id);
  setPaiements(data_paiements);
}


console.log(paiements)



async function handleSupprimer(paymentId) {
  const paiement = paiements.find((p) => p.id === paymentId);
  const nbApresLui = paiements.filter(
    (p) => p.dateRaw && paiement?.dateRaw && p.dateRaw > paiement.dateRaw
  ).length;

  const message =
    nbApresLui > 0
      ? `Supprimer ce paiement supprimera aussi ${nbApresLui} paiement(s) plus récent(s) sur cette facture. Continuer ?`
      : "Supprimer ce paiement ?";

  if (!window.confirm(message)) return;

  try {
    const { supprimes, echecs } = await supprimerPaiementEtSuivants(
      selectedInvoice.id,
      paymentId
    );

    if (echecs.length > 0) {
      alert(
        `${supprimes.length} paiement(s) supprimé(s), échec sur le(s) reste. Vérifie l'état de la facture.`
      );
    }

    // Rafraîchit la liste des paiements affichée
    const data_paiements = await getInvoicePayments(selectedInvoice.id);
    setPaiements(data_paiements);

    // Rafraîchit aussi la liste des factures (totalpaid/remaintopay changent)
    await load();
  } catch (error) {
    alert("Erreur lors de la suppression du paiement.");
    console.error(error);
  }
}


  if(loading){

    return (
      <div className="flex justify-center mt-20">
        <span className="loading loading-spinner loading-lg"/>
      </div>
    );

  }

  return (

    <div className="max-w-6xl mx-auto p-6">

      <button
        className="btn btn-outline mb-5"
        onClick={()=>navigate("/front")}
      >

        <ArrowLeft size={18}/>

        Retour

      </button>

      <h1 className="text-3xl font-bold mb-6">

        <FileText className="inline mr-2"/>

        Mes factures

      </h1>

      <div className="overflow-x-auto">

        <table className="table table-zebra">

          <thead>

            <tr>
                <th>Référence</th>
                <th>Date</th>
                <th>Total</th>
                <th>Payé</th>
                <th>Reste</th>
                <th>Etat</th>
                <th>Action</th>
            </tr>

          </thead>

          <tbody>

            {invoices.map(inv=>(

              <tr key={inv.id}>

                <td>

                  {inv.ref}

                </td>

                <td>

                  <Calendar
                    size={16}
                    className="inline mr-2"
                  />

                  {formatDate(inv.date)}

                </td>

                <td>

                  {formatMoney(inv.total_ttc)}

                </td>

                <td>

                  {formatMoney(inv.totalpaid)}

                </td>

                <td>

                  {formatMoney(inv.remaintopay)}

                </td>

                <td>

                  {Number(inv.paye)===1 ? (

                    <span className="badge badge-success">

                      Payée

                    </span>

                  ) : (

                    <span className="badge badge-warning">

                      En attente

                    </span>

                  )}

                </td>

                <td>
                  <Link
                      to={`/front/invoices/${inv.id}/pay`}
                      className="btn btn-primary btn-sm"
                  >
                      Payer
                  </Link>


                  {Number(inv.totalpaid) === 0 && (

                      <Link
                          to={`/front/invoices/${inv.id}/edit`}
                          className="btn btn-outline btn-sm"
                      >
                          Modifier
                      </Link>

                    )}
                </td>


   <td>
  <button
    className="btn btn-outline btn-sm"
    onClick={() => handleAfficher(inv)}
  >
    afficher
  </button>
</td>

              </tr>


            ))}

          </tbody>

        </table>



        

      </div>

      {
                selectedInvoice && (
                  <div>
                    {
                      selectedInvoice.ref
                    }



<p>
                     Ses paiements
</p>
                   

                   <table className="table table-zebra">
  <thead>
    <tr>
      <th>Date</th>
      <th>Montant</th>
      <th>Mode</th>
      <th>Action</th>
    </tr>
  </thead>
  <tbody>
    {paiements.map(p => (
      <tr key={p.id}>
        <td>{p.date} </td>

        <td>{formatMontant(p.amount)}</td>
        <td>{p.type}</td>
        <td>
          <button
          className="btn btn-danger"
          onClick={() => handleSupprimer(p.id)}
          >
            Supprimer
          </button>
        </td>
      </tr>
    ))}
  </tbody>
</table>

                  </div>
                )
}

    </div>

  );

}