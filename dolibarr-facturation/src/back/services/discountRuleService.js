import {
    sqliteDelete,
    sqliteGet,
    sqlitePost,
    sqlitePut
} from "./sqliteApi";


export function getDiscountRules(){

    return sqliteGet(
        "/discount-rules"
    );

}


export function getRemises(){

    return sqliteGet(
        "/avec-remise"
    );

}


export function getRemboursements(){


    console.log("fa maninona")
    return sqliteGet(
        "/avec-remise/remboursement"
    );


}


export function deleteRemboursement(id) {
    return sqliteDelete(
        `/avec-remise/remboursement/${id}`
    );
}



export function createAvecRemise(data){

    return sqlitePost(
        "/avec-remise",
        data
    );

}


export function createRemboursement(data){

    return sqlitePost(
        "/avec-remise/remboursement",
        data
    );

}


export function createDiscountRule(data){

    return sqlitePost(
        "/discount-rules",
        data
    );

}


export function resetAvecRemise(){

    console.log("reset")
    return sqlitePost(
        "/avec-remise/reset"
    );

}


export function updateDiscountRule(id,data){

    return sqlitePut(
        `/discount-rules/${id}`,
        data
    );

}


export function deleteDiscountRule(id){

    return sqliteDelete(
        `/discount-rules/${id}`
    );

}


export function getRemisesParInvoiceId(id){

    return sqliteGet(
        `/avec-remise/${id}`
    );

}


export function deleteAvecRemiseByRef(ref) {
  return sqliteDelete(`/avec-remise/by-ref/${encodeURIComponent(ref)}`);
}


export function deleteAvecRemiseByNum(num) {
  return sqliteDelete(`/avec-remise/by-num/${encodeURIComponent(num)}`);
}



export function deleteAvecRemiseByInvoice(id) {
    return sqliteDelete(
        `/avec-remise/invoice/${id}`
    );
}

/**
 * Retourne le discount_percent applicable pour un nombre de jours donné,
 * en cherchant la règle correspondante (min_days <= jours < max_days).
 */
export function getDiscountPercentByDays(rules, numberOfDays){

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


/**
 * Calcule le discountPercent RÉEL applicable à un paiement précis,
 * en fonction du nombre de jours écoulés entre la date de la facture
 * (timestamp Unix) et la date du paiement.
 *
 * Utilisé à chaque paiement (immédiat total/partiel, ou solde plus tard) :
 * il n'y a plus de remise "figée" par facture, chaque paiement recalcule
 * la sienne selon sa propre date.
 */
export async function computeDiscountForPayment(invoiceDateTimestamp, paymentDate){

    const rules = await getDiscountRules();

    const paymentTimestamp = Math.floor(
        new Date(paymentDate).getTime() / 1000
    );

    const joursEcoules = Math.floor(
        (paymentTimestamp - invoiceDateTimestamp) / 86400
    );

    return getDiscountPercentByDays(
        rules,
        Math.max(0, joursEcoules)
    );

}