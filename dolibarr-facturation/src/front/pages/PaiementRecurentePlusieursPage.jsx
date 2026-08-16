import {
    ArrowLeft,
    FileText
} from "lucide-react";
import { useEffect, useState } from "react";

import {
    useNavigate
} from "react-router-dom";

import { getInvoices } from "../../back/services/invoiceService";
import { getBankAccounts, payInvoiceReticentePlusieursFatures } from "../../back/services/paymentService";

const formatMoney = (n) =>
    new Intl.NumberFormat("fr-FR").format(Number(n)) + " Ar";

const formatDate = (timestamp) => {
    if (!timestamp) return "";

    return new Date(timestamp * 1000)
        .toLocaleDateString("fr-FR");
};

export default function PaiementRecurentePlusieursPage() {

    const navigate = useNavigate();

    const [loading, setLoading] = useState(true);
    const [invoices, setInvoices] = useState([]);
    const [accounts, setAccounts] = useState([]);

    const [accountId, setAccountId] = useState("");
    const [selectedInvoice, setSelectedInvoice] = useState(null);
    const [selectedInvoiceIds, setSelectedInvoiceIds] = useState([]);

    function toggleInvoice(id) {
    setSelectedInvoiceIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
    }

    const [form, setForm] = useState({
        montant: "",
        date_debut_reglement: "",
        intervalle: "",
        nombre_paiement: ""
    }
    );

    useEffect(() => {

        load();

    }, []);

    async function load() {

        const client = JSON.parse(
            localStorage.getItem("front_client")
        );

        if (!client) {

            navigate("/front/login");

            return;
        }

        const data = await getInvoices();

        const acc =
            await getBankAccounts();

        setAccounts(acc);

        // Sélectionne le premier compte bancaire par défaut
        // (évite que accountId reste à "" tant que l'utilisateur
        // ne touche pas manuellement au select)
        if (Array.isArray(acc) && acc.length > 0) {
            setAccountId(acc[0].id);
        }

        setInvoices(data);

        setLoading(false);

    }


    async function handleSelect(e) {
        const id = e.target.value;

        const invoice = invoices.find(
            (inv) => String(inv.id) === String(id)
        );

        setSelectedInvoice(invoice);
    }


    async function handleSubmit(e) {
        e.preventDefault();

        if (!accountId || Number(accountId) < 1) {
            alert("Veuillez sélectionner un compte bancaire.");
            return;
        }
        if (selectedInvoiceIds.length === 0) {
            alert("Veuillez sélectionner au moins une facture.");
            return;
        }
        if (!form.montant || Number(form.montant) <= 0) {
            alert("Veuillez saisir un montant valide.");
            return;
        }
        if (!form.nombre_paiement || Number(form.nombre_paiement) <= 0) {
            alert("Veuillez saisir un nombre de paiements valide.");
            return;
        }

        await payInvoiceReticentePlusieursFatures(
            selectedInvoiceIds,
            form.montant,
            accountId,
            form.intervalle,
            form.date_debut_reglement,
            form.nombre_paiement
        );
        }


    if (loading) {

        return (
            <div className="flex justify-center mt-20">
                <span className="loading loading-spinner loading-lg" />
            </div>
        );

    }

    return (

        <div className="max-w-6xl mx-auto p-6">

            <button
                className="btn btn-outline mb-5"
                onClick={() => navigate("/front")}
            >

                <ArrowLeft size={18} />

                Retour

            </button>

            <h1 className="text-3xl font-bold mb-6">

                <FileText className="inline mr-2" />

                Mes factures

            </h1>



                    {invoices.map(inv => (

                        <div 
                        className="card card-border bg-base-100 w-96"
                        key={inv.id}
                        >

                        
                    <div
                        className="card-body"
                        key={inv.id}>
                        {inv.id} -------- {inv.ref}

                        <div
                        className="card-actions justify-end"
                        >
                            <input
                        type="checkbox"
                        className="checkbox"
                        checked={selectedInvoiceIds.includes(inv.id)}
                        onChange={() => toggleInvoice(inv.id)}
                        />
                        </div>
                        
                    </div>
                    </div>
                    ))}
                    <form onSubmit={handleSubmit}>

                        <p>
                            Paiements  recurente
                        </p>


                        {/* <p>Facture : {selectedInvoice.ref}</p> */}



                        <input
                            type="number"
                            className="input"
                            placeholder="Montant a payer"
                            value={form.montant}
                            onChange={(e) => {
                                setForm({
                                    ...form,
                                    montant: e.target.value
                                })
                            }}
                        />


                        <p>
                            <select
                                className="select select-bordered"

                                value={accountId}

                                onChange={(e) =>
                                    setAccountId(e.target.value)
                                }
                            >

                                {accounts.length === 0 && (
                                    <option value="">
                                        Aucun compte disponible
                                    </option>
                                )}

                                {

                                    accounts.map(a =>

                                        <option
                                            key={a.id}
                                            value={a.id}
                                        >

                                            {a.label}

                                        </option>

                                    )

                                }

                            </select>
                        </p>
                        <input
                            type="date"
                            className="input"
                            placeholder="date  a payer"
                            value={form.date_debut_reglement}
                            onChange={(e) => {
                                setForm({
                                    ...form,
                                    date_debut_reglement: e.target.value
                                })
                            }}
                        />


                        <p>
                            <input
                                type="number"
                                className="input"
                                placeholder="intervalle"
                                value={form.intervalle}
                                onChange={(e) => {
                                    setForm({
                                        ...form,
                                        intervalle: e.target.value
                                    })
                                }}
                            />
                        </p>



                        <p>
                            <input
                                type="number"
                                className="input"
                                placeholder="nombre de paiemnt"
                                value={form.nombre_paiement}
                                onChange={(e) => {
                                    setForm({
                                        ...form,
                                        nombre_paiement: e.target.value
                                    })
                                }}
                            />
                        </p>



                        <button className="btn btn-primary">
                            Payer
                        </button>


                    </form>



            



            


        </div>

    );

}