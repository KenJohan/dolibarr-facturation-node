import { get, post } from "./api";
import { computeDiscountForPayment, createAvecRemise } from "./discountRuleService";
import { validateInvoice } from "./invoiceService";


/**
 * Convertit une date JS en timestamp Dolibarr
 */
function toTimestamp(date){

    return Math.floor(
        new Date(date).getTime() / 1000
    );
}

/**
 * Fonction interne : renvoie la ref du paiement nouvellement créé pour
 * une facture, en comparant l'état des paiements avant/après.
 * (Même logique que dans paymentService.js, dupliquée ici pour ne pas
 * créer de dépendance croisée entre les deux services.)
 */
async function getNewPaymentRef(invoiceId, refsAvant) {
    const paiementsApres = await get(`/invoices/${invoiceId}/payments`);
    const nouveau = (Array.isArray(paiementsApres) ? paiementsApres : [])
        .find((p) => !refsAvant.has(p.ref));
    return nouveau ? nouveau.ref : null;
}

/**
 * Fonction interne : récupère les refs des paiements existants sur une
 * facture, à appeler AVANT un nouveau paiement pour pouvoir retrouver
 * ensuite le paiement fraîchement créé (via getNewPaymentRef).
 */
async function getRefsAvant(invoiceId) {
    const paiementsAvant = await get(`/invoices/${invoiceId}/payments`);
    return new Set(
        (Array.isArray(paiementsAvant) ? paiementsAvant : []).map((p) => p.ref)
    );
}

/**
 * Création facture depuis panier.
 *
 * IMPORTANT : le client paie toujours le montant TTC COMPLET (Dolibarr facture
 * le total, sans jamais déduire la remise liée au délai de paiement). La remise
 * liée au délai est calculée APRÈS le paiement et enregistrée séparément
 * (table dédiée, via createAvecRemise), pour être reversée au client ensuite.
 * Elle est recalculée dynamiquement selon le nombre de jours réellement
 * écoulés entre la date de facture et la date effective du paiement.
 */
export async function createOrderInvoice({
    clientId,
    cart,
    discountPercent,      // remise "estimée" affichée au checkout (informatif)
    paymentDate,
    paymentMode,
    paymentMethod,
    bankAccount,
    depositAmount,
    totalTTC,
    alefa,                 // informatif uniquement, ne sert plus au calcul du paiement
    paymentSplit = "full",   // "full" | "partial"
    montantVerse,            // montant réellement encaissé maintenant (basé sur le TTC complet)
    resteAPayer               // solde restant dû (basé sur le TTC complet)
}) {
    try {
        const invoiceDate = toTimestamp(new Date());

        const invoiceBody = {
            socid: clientId,
            date: invoiceDate,
            note_public:
                `Commande web - remise estimée ${discountPercent}%` +
                (paymentMode === "now" && paymentSplit === "partial"
                    ? ` - Acompte de ${montantVerse} (solde ${resteAPayer})`
                    : "")
        };

        if (paymentMode === "later") {
            invoiceBody.date_lim_reglement = toTimestamp(paymentDate);
        }

        const invoiceId = await post("/invoices", invoiceBody);

        // Lignes produits AVEC remise_percent directement sur chaque ligne
        // -> Dolibarr recalcule lui-même la TVA sur le HT remisé
        for (const item of cart) {
            await post(`/invoices/${invoiceId}/lines`, {
                fk_product: item.id,
                desc: item.label,
                qty: item.qty,
                subprice: item.price,
                tva_tx: item.tva ?? 20,
                remise_percent: item.remise_par_produit // <-- le vrai champ Dolibarr
            });
        }

        await validateInvoice(invoiceId);

        // Récupération de la facture créée
        const invoice = await get(`/invoices/${invoiceId}`);

        // Montant réellement à encaisser maintenant.
        // Basé sur le TOTAL TTC complet (pas de remise déduite ici).
        const montantAEncaisser =
            paymentMode === "now"
                ? Number(
                    paymentSplit === "partial"
                        ? montantVerse
                        : totalTTC
                )
                : 0;

        if (paymentMode === "now" && montantAEncaisser > 0) {

            // Refs des paiements existants AVANT ce paiement (normalement
            // aucun sur une facture qui vient d'être créée, mais on reste
            // cohérent avec le pattern utilisé partout ailleurs).
            const refsAvant = await getRefsAvant(invoiceId);

            // IMPORTANT : /invoices/{id}/payments ne permet pas d'imposer un
            // montant personnalisé (Dolibarr règle systématiquement le reste
            // à payer total de la facture). Pour un paiement partiel (acompte),
            // il faut passer par /invoices/paymentsdistributed avec un
            // arrayofamounts.
            await post(
                `/invoices/paymentsdistributed`,
                {
                    datepaye: toTimestamp(paymentDate),
                    paymentid: Number(paymentMethod),
                    accountid: Number(bankAccount),
                    closepaidinvoices:
                        paymentSplit === "partial" ? "no" : "yes",
                    arrayofamounts: {
                        [invoiceId]: {
                            amount: String(montantAEncaisser),
                            multicurrency_amount: ""
                        }
                    }
                }
            );

            // Calcul de la remise RÉELLE (recalculée selon jours écoulés),
            // appliquée sur le montant réellement encaissé maintenant.
            // Enregistrée pour être reversée au client APRÈS paiement.
            const discountPercentReel = await computeDiscountForPayment(
                invoiceDate,
                paymentDate
            );


            const remise_alefa = montantAEncaisser * discountPercentReel / 100 ;

            const montant_alefa = montantAEncaisser - remise_alefa;

            const paymentRef = await getNewPaymentRef(invoiceId, refsAvant);

            await createAvecRemise({
                invoice_id: invoice.id,
                num_facture: invoice.ref,
                montant: montant_alefa  ,
                remise_montant: montantAEncaisser * discountPercentReel / 100,
                payment_ref: paymentRef
            });
        }

        return invoiceId;
    }
    catch (error) {
        console.error("Erreur création commande :", error);
        throw error;
    }
}

/**
 * Encaissement du solde restant sur une facture déjà créée
 * (à appeler plus tard, ex: depuis une page "Régler le solde").
 *
 * Recalcule la remise réelle selon les jours écoulés depuis la date de
 * facture jusqu'à la date de CE paiement précis (indépendant du/des
 * paiement(s) précédent(s) sur la même facture).
 */
export async function payInvoiceBalance({
    invoiceId,
    amount,
    paymentDate,
    paymentMethod,
    bankAccount,
    closeInvoice = true
}) {
    try {
        const invoice = await get(`/invoices/${invoiceId}`);
        const now = paymentDate || new Date();

        // Refs des paiements existants AVANT ce paiement, pour retrouver
        // ensuite la ref du paiement fraîchement créé.
        const refsAvant = await getRefsAvant(invoiceId);

        // IMPORTANT : comme documenté dans paymentService.js, l'endpoint
        // POST /invoices/{id}/payments ne permet PAS d'imposer un montant
        // personnalisé - Dolibarr règle automatiquement tout le reste à
        // payer de la facture, quel que soit le "amount" envoyé. Pour un
        // règlement de solde (montant précis), il faut passer par
        // /invoices/paymentsdistributed avec un arrayofamounts.
        await post(
            `/invoices/paymentsdistributed`,
            {
                datepaye: toTimestamp(now),
                paymentid: Number(paymentMethod),
                accountid: Number(bankAccount),
                closepaidinvoices: closeInvoice ? "yes" : "no",
                arrayofamounts: {
                    [invoiceId]: {
                        amount: String(Number(amount)),
                        multicurrency_amount: ""
                    }
                }
            }
        );

        // discount recalculé selon le nombre de jours écoulés
        // entre la date de facture (invoice.date) et la date de ce paiement
        const discountPercentReel = await computeDiscountForPayment(
            invoice.date,
            now
        );

        const paymentRef = await getNewPaymentRef(invoiceId, refsAvant);

        await createAvecRemise({
            invoice_id: invoice.id,
            num_facture: invoice.ref,
            montant: Number(amount),
            remise_montant: Number(amount) * discountPercentReel / 100,
            payment_ref: paymentRef
        });

    } catch (error) {
        console.error("Erreur paiement du solde :", error);
        throw error;
    }
}