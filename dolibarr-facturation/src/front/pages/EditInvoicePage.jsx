import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";

import {
  getInvoice,
  updateInvoiceAndRevalidate
} from "../../back/services/invoiceService";


const formatMoney = (n) =>
  new Intl.NumberFormat("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(n) || 0) + " Ar";


export default function EditInvoicePage() {

  const { id } = useParams();
  const navigate = useNavigate();

  const [invoice, setInvoice] = useState(null);
  const [lines, setLines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);


  useEffect(() => {
    load();
  }, [id]);


  async function load() {
    try {
      setLoading(true);
      const data = await getInvoice(id);

      // Blocage si la facture a le moindre paiement enregistré
      if (Number(data.totalpaid) > 0) {
        setError(
          "Cette facture a déjà un paiement enregistré, elle ne peut plus être modifiée."
        );
        return;
      }

      setInvoice(data);

      // Dolibarr renvoie généralement les lignes dans `data.lines`
      const invoiceLines = (data.lines || []).map(l => ({
        id: l.id,
        desc: l.desc || l.product_label || "",
        qty: Number(l.qty),
        subprice: Number(l.subprice),
        tva_tx: Number(l.tva_tx),
      }));

      setLines(invoiceLines);

    } catch (err) {
      console.error(err);
      setError("Impossible de charger la facture.");
    } finally {
      setLoading(false);
    }
  }


  function updateLineField(lineId, field, value) {

    setLines(current =>
      current.map(line =>
        line.id === lineId
          ? { ...line, [field]: value }
          : line
      )
    );

  }


  async function handleSave() {

    try {
      setSaving(true);
      setError(null);

      await updateInvoiceAndRevalidate(id, lines);

      navigate("/front/invoices");

    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.error?.message ||
        "Erreur lors de la mise à jour de la facture."
      );
    } finally {
      setSaving(false);
    }

  }


  if (loading) {
    return (
      <div className="flex justify-center mt-20">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }


  if (error && !invoice) {
    return (
      <div className="max-w-3xl mx-auto p-6">

        <button
          className="btn btn-outline mb-5"
          onClick={() => navigate("/front/invoices")}
        >
          <ArrowLeft size={18} />
          Retour
        </button>

        <div className="alert alert-error">
          {error}
        </div>

      </div>
    );
  }


  return (

    <div className="max-w-4xl mx-auto p-6">

      <button
        className="btn btn-outline mb-5"
        onClick={() => navigate("/front/invoices")}
      >
        <ArrowLeft size={18} />
        Retour
      </button>

      <h1 className="text-3xl font-bold mb-6">
        Modifier la facture {invoice?.ref}
      </h1>

      {error && (
        <div className="alert alert-error mb-4">
          {error}
        </div>
      )}

      <div className="overflow-x-auto">

        <table className="table table-zebra">

          <thead>
            <tr>
              <th>Produit</th>
              <th>Qté</th>
              <th>Prix HT unitaire</th>
              <th>TVA %</th>
              <th>Total HT ligne</th>
            </tr>
          </thead>

          <tbody>

            {lines.map(line => (

              <tr key={line.id}>

                <td>{line.desc}</td>

                <td>{line.qty}</td>

                <td>
                  <input
                    type="number"
                    step="0.01"
                    className="input input-bordered input-sm w-28"
                    value={line.subprice}
                    onChange={e =>
                      updateLineField(
                        line.id,
                        "subprice",
                        Number(e.target.value)
                      )
                    }
                  />
                </td>

                <td>
                  <input
                    type="number"
                    step="0.1"
                    className="input input-bordered input-sm w-20"
                    value={line.tva_tx}
                    onChange={e =>
                      updateLineField(
                        line.id,
                        "tva_tx",
                        Number(e.target.value)
                      )
                    }
                  />
                </td>

                <td>
                  {formatMoney(line.subprice * line.qty)}
                </td>

              </tr>

            ))}

          </tbody>

        </table>

      </div>

      <button
        className="btn btn-primary mt-6"
        disabled={saving}
        onClick={handleSave}
      >
        <Save size={18} />
        {saving ? "Enregistrement..." : "Enregistrer les modifications"}
      </button>

    </div>

  );

}