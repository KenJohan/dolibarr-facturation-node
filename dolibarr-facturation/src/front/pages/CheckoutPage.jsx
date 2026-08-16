import {
    CalendarDays,
    CheckCircle,
    Receipt,
    ShoppingBag
} from "lucide-react";
import {
    useContext,
    useEffect,
    useState
} from "react";

import { useNavigate } from "react-router-dom";
import {
    CartContext
} from "../context/CartContext";

import { getBankAccounts } from "../../back/services/bankAccountService";
import { getDiscountRules } from "../../back/services/discountRuleService";
import { createOrderInvoice } from "../../back/services/orderService";
import { getPaymentTypes } from "../../back/services/paymentTypeService";

const formatMontant = (value) => {
    return new Intl.NumberFormat(
        "fr-FR",
        {
            maximumFractionDigits: 0
        }
    ).format(value || 0)
        + " Ar";
};

export default function CheckoutPage() {

    const {
        cart,
        client
    } = useContext(CartContext);

    const [rules, setRules] = useState([]);
    const [paymentMode, setPaymentMode] = useState("now");
    const navigate = useNavigate();
    const [days, setDays] = useState(0);
    const [loading, setLoading] = useState(false);
    const [paymentTypes, setPaymentTypes] = useState([]);
    const [bankAccounts, setBankAccounts] = useState([]);
    const [paymentMethod, setPaymentMethod] = useState("");
    const [bankAccount, setBankAccount] = useState("");

    // paiement total ou partiel (acompte)
    const [paymentSplit, setPaymentSplit] = useState("full"); // "full" | "partial"
    const [depositAmount, setDepositAmount] = useState("");

    useEffect(() => {
        loadRules();
        loadPaymentTypes();
        loadBankAccounts();
    }, []);

    async function loadPaymentTypes() {
        try {
            const data = await getPaymentTypes();
            setPaymentTypes(data);
            if (data.length) {
                setPaymentMethod(data[0].id);
            }
        } catch (err) {
            console.error(err);
        }
    }

    async function loadBankAccounts() {
        try {
            const data = await getBankAccounts();
            setBankAccounts(data);
            if (data.length) {
                setBankAccount(data[0].id);
            }
        } catch (err) {
            console.error(err);
        }
    }

    async function loadRules() {
        try {
            const data = await getDiscountRules();
            setRules(data);
        } catch (error) {
            console.error("Erreur chargement règles remise", error);
        }
    }

    function getDiscountByDays(numberOfDays) {
        const rule = rules.find(rule => {
            const min = Number(rule.min_days);
            const max =
                rule.max_days === null || rule.max_days === ""
                    ? Infinity
                    : Number(rule.max_days);
            return numberOfDays >= min && numberOfDays < max;
        });
        return rule ? Number(rule.discount_percent) : 0;
    }

    const paymentDays = paymentMode === "now" ? 0 : Number(days);

    // Remise ESTIMÉE selon le délai actuellement sélectionné.
    // Purement informatif : le client paie toujours le TOTAL TTC (comme Dolibarr
    // l'exige), la remise réelle est calculée et enregistrée APRÈS le paiement,
    // côté backend (voir orderService.js / computeDiscountForPayment).
    const discount = getDiscountByDays(paymentDays);

    /*
        Détail par ligne, dans l'ordre légal (identique à orderService.js / Dolibarr) :
        1) Remise produit (remise_par_produit) appliquée sur le HT brut -> HT net
        2) TVA recalculée sur le HT net
        3) TTC = HT net + TVA
    */
    const cartWithTva = cart.map(item => {
        const tauxTva = item.tva ?? 20;
        const tauxRemise = item.remise_par_produit ?? 0;

        const montantBrutHT = item.price * item.qty;
        const montantRemise = montantBrutHT * tauxRemise / 100;
        const montantHT = montantBrutHT - montantRemise;

        const montantTva = montantHT * tauxTva / 100;
        const montantTTC = montantHT + montantTva;

        return {
            ...item,
            tauxTva,
            tauxRemise,
            montantBrutHT,
            montantRemise,
            montantHT,
            montantTva,
            montantTTC
        };
    });

    // Totaux du panier après remise produit uniquement (remise "délai" pas encore appliquée ici)
    const totalHTGlobal = cartWithTva.reduce(
        (sum, item) => sum + item.montantHT,
        0
    );
    const totalTvaGlobal = cartWithTva.reduce(
        (sum, item) => sum + item.montantTva,
        0
    );
    const totalTTCGlobal = totalHTGlobal + totalTvaGlobal;

    /*
        Remise ESTIMÉE liée au délai de paiement.
        Ne réduit PAS le montant à payer maintenant (Dolibarr facture le TTC
        complet). C'est une ristourne calculée après coup, reversée au client
        séparément (table dédiée, via createAvecRemise), après paiement.
    */
    const montantRemiseEstimee = totalTTCGlobal * discount / 100; // ristourne estimée
    const discountAmount = totalTTCGlobal - montantRemiseEstimee; // net "final" théorique (informatif uniquement)

    // Montant réellement encaissé maintenant : basé sur le TOTAL TTC complet,
    // car Dolibarr facture toujours le montant plein (pas de remise déduite ici).
    const montantVerse =
        paymentSplit === "full"
            ? totalTTCGlobal
            : Math.min(Number(depositAmount) || 0, totalTTCGlobal);

    const resteAPayer = totalTTCGlobal - montantVerse;

    async function handleSubmit() {
        try {
            setLoading(true);

            if (
                paymentMode === "now" &&
                paymentSplit === "partial" &&
                (!depositAmount || Number(depositAmount) <= 0)
            ) {
                alert("Veuillez indiquer un montant d'acompte valide");
                return;
            }

            if (paymentMode === "later" && (!days || Number(days) <= 0)) {
    alert("Veuillez indiquer un nombre de jours valide");
    return;
}

            const storedClient = localStorage.getItem("front_client");
            if (!storedClient) {
                alert("Client non connecté");
                return;
            }

            const { id: clientId } = JSON.parse(storedClient);
            if (!clientId) {
                alert("Client non connecté");
                return;
            }

            const invoiceId = await createOrderInvoice({
                clientId,
                cart,
                discountPercent: discount,
                paymentDate:
                    paymentMode === "now"
                        ? new Date()
                        : new Date(Date.now() + paymentDays * 86400000),
                paymentMode,
                paymentMethod,
                bankAccount,
                depositAmount: depositAmount,
                totalTTC: totalTTCGlobal,
                alefa: discountAmount,
                paymentSplit,
                montantVerse,
                resteAPayer
            });

            navigate(`/front/payment-success/${invoiceId}`);
        } catch (error) {
            console.error(error);
            alert("Erreur lors de la commande");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="
            min-h-screen
            bg-base-200
            p-6
        ">

            <div className="
                max-w-5xl
                mx-auto
            ">
                <h1 className="
                    text-3xl
                    font-bold
                    mb-6
                ">
                    Paiement
                </h1>
                <div className="
                    grid
                    md:grid-cols-2
                    gap-6
                ">

                    {/* PANIER */}
                    <div className="
                        card
                        bg-base-100
                        shadow-xl
                    ">

                        <div className="card-body">
                            <h2 className="card-title">
                                <ShoppingBag />
                                Votre panier
                            </h2>
                            {
                                cartWithTva.map(item => (

                                    <div
                                        key={item.id}
                                        className="
                                            py-2
                                            border-b
                                            border-base-200
                                            last:border-b-0
                                        "
                                    >
                                        <div className="
                                            flex
                                            justify-between
                                        ">
                                            <span>

                                                {item.label}
                                                {" x "}
                                                {item.qty}

                                            </span>
                                            <span>

                                                {
                                                    formatMontant(
                                                        item.montantHT
                                                    )
                                                }

                                            </span>
                                        </div>

                                        {item.tauxRemise > 0 && (
                                            <div className="
                                                flex
                                                justify-between
                                                text-xs
                                                text-success
                                            ">
                                                <span>
                                                    Remise produit {item.tauxRemise} %
                                                </span>
                                                <span>
                                                    -{formatMontant(item.montantRemise)}
                                                </span>
                                            </div>
                                        )}

                                        <div className="
                                            flex
                                            justify-between
                                            text-xs
                                            opacity-60
                                            mt-1
                                        ">
                                            <span>
                                                TVA {item.tauxTva} %
                                                {" "}
                                                ({formatMontant(item.montantTva)})
                                            </span>
                                            <span>
                                                TTC : {formatMontant(item.montantTTC)}
                                            </span>
                                        </div>

                                    </div>

                                ))
                            }

                            <div className="divider" />

                            {/* Récap TVA */}
                            <div className="
                                space-y-1
                                text-sm
                            ">
                                <div className="
                                    flex
                                    justify-between
                                ">
                                    <span>Total HT</span>
                                    <span>{formatMontant(totalHTGlobal)}</span>
                                </div>
                                <div className="
                                    flex
                                    justify-between
                                    opacity-70
                                ">
                                    <span>
                                        <Receipt size={14} className="inline mr-1" />
                                        Total TVA
                                    </span>
                                    <span>{formatMontant(totalTvaGlobal)}</span>
                                </div>
                                <div className="
                                    flex
                                    justify-between
                                    font-bold
                                    text-base
                                    pt-1
                                ">
                                    <span>Total TTC</span>
                                    <span>{formatMontant(totalTTCGlobal)}</span>
                                </div>
                            </div>
                        </div>

                    </div>
                    {/* PAIEMENT */}

                    <div className="
                        card
                        bg-base-100
                        shadow-xl
                    ">

                        <div className="card-body">
                            <h2 className="card-title">

                                <CalendarDays />

                                Règlement

                            </h2>
                            <label className="
                                flex
                                justify-between
                                cursor-pointer
                            ">

                                <span>
                                    Maintenant
                                </span>

                                <input
                                    type="radio"
                                    className="radio"
                                    checked={
                                        paymentMode === "now"
                                    }
                                    onChange={() => {
                                        setPaymentMode(
                                            "now"
                                        );
                                        setDays(0);
                                    }}
                                />

                            </label>
                            <label className="
                                flex
                                justify-between
                                cursor-pointer
                                mt-3
                            ">

                                <span>
                                    Dans X jours
                                </span>
                                <input
                                    type="radio"
                                    className="radio"
                                    checked={
                                        paymentMode === "later"
                                    }

                                    onChange={() => {
                                        setPaymentMode(
                                            "later"
                                        );
                                        setPaymentSplit("full");
                                        setDepositAmount("");
                                    }}

                                />

                            </label>
                            {
                                paymentMode === "later" &&

                                <input

                                    type="number"

                                    min="1"

                                    className="
                                        input
                                        input-bordered
                                        mt-4
                                    "

                                    placeholder="Nombre de jours"

                                    value={days}

                                    onChange={
                                        e =>
                                            setDays(
                                                e.target.value
                                            )
                                    }

                                />

                            }

                            {/*
                                Remise ESTIMÉE (informatif uniquement).
                                Le client paie toujours le total TTC ;
                                la remise réelle est calculée et reversée
                                APRÈS paiement, côté backend.
                            */}
                            <div className="
                                alert
                                alert-info
                                mt-4
                            ">
                                <div>

                                    Remise estimée (délai sélectionné) :
                                    <b className="ml-2">
                                        {discount} %
                                    </b>

                                </div>
                                <div>

                                    Ristourne estimée (reversée après paiement) :
                                    <b className="ml-2">

                                        {
                                            formatMontant(
                                                montantRemiseEstimee
                                            )
                                        }

                                    </b>
                                </div>

                                <div className="
                                    text-xs
                                    opacity-70
                                    mt-1
                                ">
                                    Vous payez le montant total de la facture ; la remise réelle est calculée et reversée après paiement, selon la date effective de règlement.
                                </div>
                            </div>

                            {/* Choix paiement total / partiel — uniquement si "Maintenant" */}
                            {paymentMode === "now" && (
                                <div className="mt-4">
                                    <label className="label">
                                        <span className="label-text font-semibold">
                                            Mode de règlement
                                        </span>
                                    </label>

                                    <label className="
                                        flex
                                        justify-between
                                        cursor-pointer
                                    ">
                                        <span>Paiement total</span>
                                        <input
                                            type="radio"
                                            className="radio"
                                            checked={paymentSplit === "full"}
                                            onChange={() => {
                                                setPaymentSplit("full");
                                                setDepositAmount("");
                                            }}
                                        />
                                    </label>

                                    <label className="
                                        flex
                                        justify-between
                                        cursor-pointer
                                        mt-2
                                    ">
                                        <span>Paiement en plusieurs fois (acompte)</span>
                                        <input
                                            type="radio"
                                            className="radio"
                                            checked={paymentSplit === "partial"}
                                            onChange={() => setPaymentSplit("partial")}
                                        />
                                    </label>

                                    {paymentSplit === "partial" && (
                                        <div className="mt-3">
                                            <input
                                                type="number"
                                                min="0"
                                                max={totalTTCGlobal}
                                                className="
                                                    input
                                                    input-bordered
                                                    w-full
                                                "
                                                placeholder="Montant versé maintenant"
                                                value={depositAmount}
                                                onChange={e => setDepositAmount(e.target.value)}
                                            />
                                            <div className="
                                                flex
                                                justify-between
                                                text-sm
                                                mt-2
                                            ">
                                                <span>Reste à payer :</span>
                                                <b>{formatMontant(resteAPayer)}</b>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="
                                text-xl
                                font-bold
                                mt-4
                            ">
                                {paymentMode === "now" ? "À payer maintenant" : "À payer"} :
                                <span className="ml-2">
                                    {formatMontant(montantVerse)}
                                </span>
                            </div>

                            {paymentMode === "now" && resteAPayer > 0 && (
                                <div className="
                                    text-sm
                                    opacity-70
                                ">
                                    Solde restant après cet acompte : {formatMontant(resteAPayer)}
                                </div>
                            )}

                            <p className="
                                text-xs
                                opacity-60
                                mt-1
                            ">
                                (Remise produit appliquée sur le HT, TVA recalculée après remise ; le montant total TTC est dû, la remise liée au délai est reversée après paiement)
                            </p>

                            <select
                                value={paymentMethod}
                                onChange={(e) => setPaymentMethod(Number(e.target.value))}
                                className="select select-bordered mt-4"
                            >
                                {paymentTypes.map(p => (
                                    <option
                                        key={p.id}
                                        value={p.id}
                                    >
                                        {p.label}
                                    </option>
                                ))}
                            </select>
                            <label className="form-control mt-4">
                                <div className="label">
                                    <span className="label-text">
                                        Compte bancaire / Caisse
                                    </span>
                                </div>
                                <select
                                    className="select select-bordered"
                                    value={bankAccount}
                                    onChange={(e) => setBankAccount(Number(e.target.value))}
                                >
                                    {bankAccounts.map(account => (
                                        <option
                                            key={account.id}
                                            value={account.id}
                                        >
                                            {account.label}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <button
                                className="
                                    btn
                                    btn-primary
                                    mt-5
                                "
                                disabled={loading}
                                onClick={
                                    handleSubmit
                                }
                            >
                                <CheckCircle size={20} />
                                {
                                    loading
                                        ?
                                        "Création..."
                                        :
                                        "Valider la commande"
                                }
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );

}