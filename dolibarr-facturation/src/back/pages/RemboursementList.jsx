import { useEffect, useState } from "react";
import { deleteRemboursement, getRemboursements } from "../services/discountRuleService";
import { annulerRemboursementSimple } from "../services/paymentService";

// import {
//     deleteRemboursement,
//     getRemboursements
// } from "../services/discountRuleService";

// import {
//     annulerRemboursementSimple
// } from "../services/dolibarrService";




export default function RemboursementList() {


    const [rules, setRules] = useState([]);
    const [loadingId, setLoadingId] = useState(null);
    const [error, setError] = useState(null);
    const [dateAnnulation, setdateAnnulation] = useState({});



    async function load() {

        try {
            const data = await getRemboursements();
            setRules(data);
        } catch (err) {
            console.error("Erreur chargement remboursements :", err);
            setError("Impossible de charger les remboursements.");
        }

    }


    useEffect(() => {
        load();
    }, []);


    async function handleAnnuler(rule) {

        const confirme = window.confirm(
            `Annuler le remboursement de ${rule.montant} pour la facture ${rule.invoice_id} ?`
        );

        if (!confirme) return;

        setLoadingId(rule.id);
        setError(null);

        try {

            // Paiement simple sur la facture, avec le montant du remboursement cliqué
            await annulerRemboursementSimple(
                rule.invoice_id,
                rule.montant,
                rule.dateAnnulation
            );

            // On supprime la ligne de remboursement correspondante
            await deleteRemboursement(rule.id);

            // On retire immédiatement la ligne de la liste affichée
            setRules(prev => prev.filter(r => r.id !== rule.id));

        } catch (err) {

            console.error("Erreur annulation remboursement :", err);
            setError(
                `Échec de l'annulation pour la facture ${rule.invoice_id}.`
            );

        } finally {

            setLoadingId(null);

        }

    }




    return (

        <div className="p-6 space-y-6">


            <div className="flex justify-between">

                <h1 className="text-2xl font-bold">
                    Remboursements
                </h1>

            </div>


            {
                error && (
                    <div className="alert alert-error">
                        {error}
                    </div>
                )
            }


            <div className="overflow-x-auto">

                <table className="table table-zebra">

                    <thead>
                        <tr>
                            <th>Invoice Id</th>
                            <th>Montant</th>
                            <th></th>
                        </tr>
                    </thead>


                    <tbody>

                        {
                            rules.map(rule => (

                                <tr key={rule.id}>

                                    <td>{rule.invoice_id}</td>

                                    <td>{rule.montant}</td>
                                    <td>{rule.dateAnnulation}</td>

                                    <td className="space-x-2">

                                        <input
                                            type="date"
                                            value={dateAnnulation[rule.id] ||'' }
                                        onChange={(e) => setdateAnnulation({... dateAnnulation,[rule.id] : e.target.value })}
                                        />

                                        <button
                                            className="btn btn-sm btn-warning"
                                            disabled={loadingId === rule.id}
                                            onClick={() => handleAnnuler(rule)}
                                        >
                                            {
                                                loadingId === rule.id
                                                    ? "En cours..."
                                                    : "Annuler Remboursement"
                                            }
                                        </button>

                                    </td>


                                </tr>

                            ))
                        }

                        {
                            rules.length === 0 && (
                                <tr>
                                    <td colSpan={3} className="text-center text-gray-400">
                                        Aucun remboursement
                                    </td>
                                </tr>
                            )
                        }


                    </tbody>

                </table>

            </div>

        </div>

    );


}