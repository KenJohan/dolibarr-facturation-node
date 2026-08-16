import { get, post, remove } from "./api";
import { computeDiscountForPayment, createAvecRemise, createRemboursement, deleteAvecRemiseByInvoice, deleteAvecRemiseByNum, getDiscountRules, getRemboursements } from "./discountRuleService";



const COMPTE_REMBOURSEMENT = "Caisse1";


const formatDate = (date) => {
  if (!date) return null;
  const [d, m, y] = date.split("/");
  return `${y}-${m}-${d}`;
};

const toNumber = (value) => {
  if (!value) return 0;
  return Number(
    String(value)
      .replace(/[\s\u00A0]/g, "")
      .replace(",", ".")
  );
};

//====================================================
// Dictionnaire : pays
//====================================================

let madagascarCountryId = null;

async function getMadagascarCountryId() {
  if (madagascarCountryId) return madagascarCountryId;

  const countries = await get("/setup/dictionary/countries?limit=500");
  const list = Array.isArray(countries) ? countries : countries?.data;

  if (!Array.isArray(list)) {
    throw new Error("Format de réponse inattendu pour /setup/dictionary/countries");
  }

  const mg = list.find(
    (c) => c.code?.toUpperCase() === "MG" || c.label?.toLowerCase() === "madagascar"
  );

  if (!mg) throw new Error("Pays 'Madagascar' introuvable dans Dolibarr.");

  madagascarCountryId = mg.id;
  return madagascarCountryId;
}

//====================================================
// Dictionnaire : modes de paiement (c_paiement)
//====================================================

let paymentTypesCache = null;

async function getPaymentTypes() {
  if (paymentTypesCache) return paymentTypesCache;

  const types = await get("/setup/dictionary/payment_types?limit=200");
  const list = Array.isArray(types) ? types : types?.data;

  if (!Array.isArray(list)) {
    throw new Error("Format de réponse inattendu pour /setup/dictionary/payment_types");
  }

  paymentTypesCache = list;
  return list;
}

async function getPaymentTypeId(code = "LIQ") {
  const types = await getPaymentTypes();
  const type = types.find((t) => t.code?.toUpperCase() === code.toUpperCase());

  if (!type) {
    console.warn(`Mode de paiement '${code}' introuvable, fallback sur le premier trouvé.`, types);
    return types[0]?.id;
  }

  return type.id;
}

//====================================================
// Comptes bancaires
//====================================================

export async function getBankAccounts() {
  return await get("/bankaccounts");
}

export async function createBankAccount(label) {
  const isCaisse = label?.toLowerCase().includes("caisse");
  const country_id = await getMadagascarCountryId();

  const body = {
    ref: label,
    label: label,
    bank: label,
    type: isCaisse ? 1 : 0,
    courant: isCaisse ? 1 : 0,
    clos: 0,
    currency_code: "MGA",
    country_id,
    account_number: "",
  };

  const response = await post("/bankaccounts", body);
  const id = typeof response === "object" ? response.id : response;
  const account = { ...body, id };

  console.log(`Compte bancaire '${label}' créé (id=${id})`);

  return account;
}

export async function findOrCreateBankAccount(accounts, label) {
  let account = accounts.find(
    (a) =>
      a.label?.toLowerCase() === label?.toLowerCase() ||
      a.ref?.toLowerCase() === label?.toLowerCase()
  );

  if (!account) {
    try {
      account = await createBankAccount(label);
      accounts.push(account);
    } catch (error) {
      if (error.response?.data?.error?.["0"] === "ErrorBankLabelAlreadyExists") {
        const fresh = await getBankAccounts();
        accounts.length = 0;
        accounts.push(...fresh);
        account = accounts.find((a) => a.label?.toLowerCase() === label?.toLowerCase());
      }
      if (!account) throw error;
    }
  }

  return account;
}

//====================================================
// Paiement
//====================================================

/**
 * Enregistre un paiement (partiel ou total) sur une facture.
 *
 * IMPORTANT : l'endpoint POST /invoices/{id}/payments ne permet PAS
 * d'imposer un montant personnalisé : Dolibarr paie automatiquement
 * "le reste à payer" de la facture, quel que soit le champ "amount"
 * envoyé dans le body. Si la facture est encore en brouillon (non
 * validée), ce reste à payer vaut 0, d'où l'erreur "TotalAmountEmpty".
 *
 * Pour appliquer un montant précis (paiement partiel notamment), il
 * faut utiliser POST /invoices/paymentsdistributed avec un
 * "arrayofamounts" indexé par id de facture :
 *   { "12": { "amount": "150", "multicurrency_amount": "" } }
 *
 * @param {number} invoiceId
 * @param {Object} payment - { date_reglement, montant }
 * @param {number} accountId
 */
export async function createPayment(invoiceId, payment, accountId) {
  const paymentid = await getPaymentTypeId("LIQ");
  const montant = toNumber(payment.montant);

  if (!montant || montant <= 0) {
    throw new Error(
      `Montant de paiement invalide pour la facture ${invoiceId} : "${payment.montant}"`
    );
  }

  const body = {
    datepaye: formatDate(payment.date_reglement),
    paymentid,
    closepaidinvoices: "no",
    accountid: accountId,
    arrayofamounts: {
      [invoiceId]: {
        amount: String(montant),
        multicurrency_amount: "",
      },
    },
  };

  console.log(
    "🔥 Body envoyé à /invoices/paymentsdistributed :",
    JSON.stringify(body, null, 2)
  );

  return await post(`/invoices/paymentsdistributed`, body);
}


export async function createPaymentAvecDate(invoiceId, payment, accountId, date) {
  const paymentid = await getPaymentTypeId("LIQ");
  const montant = toNumber(payment.montant);

  if (!montant || montant <= 0) {
    throw new Error(
      `Montant de paiement invalide pour la facture ${invoiceId} : "${payment.montant}"`
    );
  }

  const body = {
    datepaye: formatDate(date),
    paymentid,
    closepaidinvoices: "no",
    accountid: accountId,
    arrayofamounts: {
      [invoiceId]: {
        amount: String(montant),
        multicurrency_amount: "",
      },
    },
  };

  console.log(
    "🔥 Body envoyé à /invoices/paymentsdistributed :",
    JSON.stringify(body, null, 2)
  );

  return await post(`/invoices/paymentsdistributed`, body);
}

//====================================================
// Import des paiements
//====================================================

export async function getInvoicePayments(invoiceId) {
  try {
    const payments = await get(`/invoices/${invoiceId}/payments`);

    console.log("raw payments:", payments);

    if (!Array.isArray(payments)) {
      return [];
    }

    return payments.map((payment) => ({
      id: payment.ref,

      date: payment.date
        ? new Date(payment.date).toLocaleDateString("fr-FR")
        : "",

      amount: Number(payment.amount || 0),

      type:
        payment.type ||
        payment.payment_label ||
        payment.typeline ||
        "",
    }));
  } catch (error) {
    console.error(
      "Erreur récupération paiements facture",
      invoiceId,
      error.response?.data || error.message
    );

    return [];
  }
}

/**
 * Fonction interne : renvoie la ref du paiement nouvellement créé pour
 * une facture, en comparant l'état des paiements avant/après.
 */
async function getNewPaymentRef(invoiceId, refsAvant) {
  const paiementsApres = await get(`/invoices/${invoiceId}/payments`);
  const nouveau = (Array.isArray(paiementsApres) ? paiementsApres : [])
    .find((p) => !refsAvant.has(p.ref));
  return nouveau ? nouveau.ref : null;
}

// export async function importPayments(paymentsCsv, invoiceMap) {

//   const accounts = await getBankAccounts();
//   const rules = await getDiscountRules();

//   console.log("Règles de remise :", rules);

//   console.log(
//     "Comptes bancaires disponibles dans Dolibarr :",
//     accounts.map((a) => ({
//       label: a.label,
//       ref: a.ref
//     }))
//   );

//   function parseFrenchDate(dateStr) {
//     if (!dateStr) return null;
//     const [day, month, year] = dateStr.split("/").map(Number);
//     return new Date(year, month - 1, day);
//   }

//   for (const payment of paymentsCsv) {

//     try {

//       const numFacture = payment.num_facture;

//       if (!numFacture) {
//         console.warn("Aucun numéro de facture");
//         continue;
//       }

//       const invoiceId = invoiceMap[numFacture];

//       if (!invoiceId) {
//         console.warn(`Facture ${numFacture} introuvable`);
//         continue;
//       }

//       const account = await findOrCreateBankAccount(
//         accounts,
//         payment.caisse
//       );

//       // Refs des paiements existants AVANT ce paiement, pour pouvoir
//       // retrouver le nouveau paiement (et sa ref) juste après.
//       const paiementsAvant = await get(`/invoices/${invoiceId}/payments`);
//       const refsAvant = new Set(
//         (Array.isArray(paiementsAvant) ? paiementsAvant : []).map((p) => p.ref)
//       );

//       // Paiement Dolibarr
//       await createPayment(
//         invoiceId,
//         payment,
//         account.id
//       );

//       // Récupération de la facture
//       const invoice = await get(`/invoices/${invoiceId}`);

//       console.log("=================================");
//       console.log("Facture :", invoice);

//       const dateFacture = new Date(invoice.date * 1000);
//       const dateReglement = parseFrenchDate(payment.date_reglement);

//       console.log("Timestamp facture :", invoice.date);
//       console.log("Date facture :", dateFacture);
//       console.log("Date règlement CSV :", payment.date_reglement);
//       console.log("Date règlement convertie :", dateReglement);

//       dateFacture.setHours(0, 0, 0, 0);
//       dateReglement.setHours(0, 0, 0, 0);

//       const days = Math.round(
//         (dateReglement - dateFacture) /
//         (1000 * 60 * 60 * 24)
//       );

//       console.log("Nombre de jours :", days);

//       const rule = rules.find(r => {

//         const min = Number(r.min_days);

//         const max =
//           r.max_days == null
//             ? Infinity
//             : Number(r.max_days);

//         return days >= min && days < max;

//       });

//       console.log("Règle trouvée :", rule);

//       const discountPercent =
//         rule
//           ? Number(rule.discount_percent)
//           : 0;

//       console.log("Pourcentage remise :", discountPercent);

//       // Montant réellement payé (issu du CSV), et non le total_ttc de la facture
//       const montantPaye = toNumber(payment.montant);

//       console.log("Montant payé (CSV) :", montantPaye);

//       const remiseMontant =
//         montantPaye * discountPercent / 100;

//       const montant =
//         montantPaye - remiseMontant;

//       const montant_alefa = montantPaye;



//       const nouveauRef = await getNewPaymentRef(invoiceId, refsAvant);

//       console.log({
//         invoiceId: invoice.id,
//         numFacture: invoice.ref,
//         montantPaye,
//         remiseMontant,
//         montant_alefa,
//         paymentRef: nouveauRef
//       });

//       await createAvecRemise({
//         invoice_id: invoice.id,
//         num_facture: invoice.ref,
//         montant,
//         remise_montant: remiseMontant,
//         payment_ref: nouveauRef,
//       });

//       console.log(`Paiement ajouté : ${numFacture}`);

//     }
//     catch (error) {

//       console.error(
//         "Erreur paiement :",
//         error.response?.data || error.message
//       );

//     }

//   }

// }



export async function importPayments(paymentsCsv, invoiceMap) {

  const accounts = await getBankAccounts();
  const rules = await getDiscountRules();

  console.log("Règles de remise :", rules);

  console.log(
    "Comptes bancaires disponibles dans Dolibarr :",
    accounts.map((a) => ({
      label: a.label,
      ref: a.ref
    }))
  );

  // Fuseau horaire de référence de l'entreprise (Madagascar = UTC+3, sans DST).
  // Dolibarr stocke ses dates comme "minuit dans ce fuseau", pas minuit UTC.
  // On fixe cet offset en dur pour que le calcul ne dépende JAMAIS du fuseau
  // horaire de la machine qui exécute le script (navigateur, serveur, CI...).
  const COMPANY_UTC_OFFSET_HOURS = 3;

  // Convertit un timestamp Unix Dolibarr en date calendaire "pure" (minuit UTC),
  // en tenant compte du fait que le timestamp encode minuit en UTC+3.
  function dolibarrTimestampToDateOnly(unixTimestamp) {
    const shifted = new Date(
      (unixTimestamp + COMPANY_UTC_OFFSET_HOURS * 3600) * 1000
    );
    return new Date(Date.UTC(
      shifted.getUTCFullYear(),
      shifted.getUTCMonth(),
      shifted.getUTCDate()
    ));
  }

  // Parse une date "JJ/MM/AAAA" en date calendaire pure (minuit UTC).
  // Pas besoin d'offset ici : c'est juste un jour calendaire, sans notion
  // d'heure locale à corriger.
  function parseFrenchDate(dateStr) {
    if (!dateStr) return null;
    const [day, month, year] = dateStr.split("/").map(Number);
    return new Date(Date.UTC(year, month - 1, day));
  }

  for (const payment of paymentsCsv) {

    try {

      const numFacture = payment.num_facture;

      if (!numFacture) {
        console.warn("Aucun numéro de facture");
        continue;
      }

      const invoiceId = invoiceMap[numFacture];

      if (!invoiceId) {
        console.warn(`Facture ${numFacture} introuvable`);
        continue;
      }

      const account = await findOrCreateBankAccount(
        accounts,
        payment.caisse
      );

      // Refs des paiements existants AVANT ce paiement, pour pouvoir
      // retrouver le nouveau paiement (et sa ref) juste après.
      const paiementsAvant = await get(`/invoices/${invoiceId}/payments`);
      const refsAvant = new Set(
        (Array.isArray(paiementsAvant) ? paiementsAvant : []).map((p) => p.ref)
      );

      // Paiement Dolibarr
      await createPayment(
        invoiceId,
        payment,
        account.id
      );

      // Récupération de la facture
      const invoice = await get(`/invoices/${invoiceId}`);

      console.log("=================================");
      console.log("Facture :", invoice);

      const dateFacture = dolibarrTimestampToDateOnly(invoice.date);
      const dateReglement = parseFrenchDate(payment.date_reglement);

      console.log("Timestamp facture :", invoice.date);
      console.log("Date facture (calendaire) :", dateFacture.toISOString());
      console.log("Date règlement CSV :", payment.date_reglement);
      console.log("Date règlement convertie :", dateReglement.toISOString());

      const days = Math.round(
        (dateReglement - dateFacture) /
        (1000 * 60 * 60 * 24)
      );

      console.log("Nombre de jours :", days);

      const rule = rules.find(r => {

        const min = Number(r.min_days);

        const max =
          r.max_days == null
            ? Infinity
            : Number(r.max_days);

        return days >= min && days < max;

      });

      console.log("Règle trouvée :", rule);

      const discountPercent =
        rule
          ? Number(rule.discount_percent)
          : 0;

      console.log("Pourcentage remise :", discountPercent);

      // Montant réellement payé (issu du CSV), et non le total_ttc de la facture
      const montantPaye = toNumber(payment.montant);

      console.log("Montant payé (CSV) :", montantPaye);

      const remiseMontant =
        montantPaye * discountPercent / 100;

      const montant =
        montantPaye - remiseMontant;

      const montant_alefa = montantPaye;

      const nouveauRef = await getNewPaymentRef(invoiceId, refsAvant);

      console.log({
        invoiceId: invoice.id,
        numFacture: invoice.ref,
        montantPaye,
        remiseMontant,
        montant_alefa,
        paymentRef: nouveauRef
      });

      await createAvecRemise({
        invoice_id: invoice.id,
        num_facture: invoice.ref,
        montant,
        remise_montant: remiseMontant,
        payment_ref: nouveauRef,
      });

      console.log(`Paiement ajouté : ${numFacture}`);

    }
    catch (error) {

      console.error(
        "Erreur paiement :",
        error.response?.data || error.message
      );

    }

  }

}

export async function payInvoice(
    invoiceId,
    amount,
    accountId,
    invoiceDate,
    paymentCode = "LIQ"
) {

  try {
    const paymentid = await getPaymentTypeId(paymentCode);

    const now = new Date();
    const datepayeUnix = Math.floor(now.getTime() / 1000);

    // % de remise réel en fonction de la date de facture et de la date de paiement
    const discountPercentReel = await computeDiscountForPayment(
        invoiceDate, // timestamp Unix de la facture
        now          // date du paiement
    );

    const montantPaye = toNumber(amount);
    const remiseMontant = montantPaye * discountPercentReel / 100;
    const montant = montantPaye - remiseMontant;

    // Refs des paiements existants AVANT ce paiement, pour retrouver le nouveau ensuite
    const paiementsAvant = await get(`/invoices/${invoiceId}/payments`);
    const refsAvant = new Set(
      (Array.isArray(paiementsAvant) ? paiementsAvant : []).map((p) => p.ref)
    );

    const invoice = await get(`/invoices/${invoiceId}`);

    const body = {
      datepaye: datepayeUnix,
      paymentid,
      accountid: accountId,
      closepaidinvoices: "yes",
      arrayofamounts: {
        [invoiceId]: {
          amount: String(montantPaye),
          multicurrency_amount: "",
        },
      },
    };

    await post("/invoices/paymentsdistributed", body);

    const paymentRef = await getNewPaymentRef(invoiceId, refsAvant);

    await createAvecRemise({
      invoice_id: invoiceId,
      num_facture: invoice.ref,
      montant,
      remise_montant: remiseMontant,
      payment_ref: paymentRef,
    });

    return {
      success: true,
      invoiceId,
      numFacture: invoice.ref,
      montantPaye,
      remiseMontant,
      montant,
      paymentRef,
    };

  } catch (error) {
    console.error(
      "Erreur paiement :",
      error.response?.data || error.message
    );
    // On propage l'erreur pour que l'appelant sache que le paiement a échoué
    throw error;
  }
}



export async function payInvoiceSansDate(
    invoiceId,
    amount,
    accountId,
    invoiceDate,
    paymentCode = "LIQ"
) {

  try {
    const paymentid = await getPaymentTypeId(paymentCode);

    const now = new Date();
    const datepayeUnix = Math.floor(now.getTime() / 1000);

    // % de remise réel en fonction de la date de facture et de la date de paiement
    const discountPercentReel = await computeDiscountForPayment(
        invoiceDate, // timestamp Unix de la facture
        now          // date du paiement
    );

    const montantPaye = toNumber(amount);
    const remiseMontant = montantPaye * discountPercentReel / 100;
    const montant = montantPaye - remiseMontant;

    // Refs des paiements existants AVANT ce paiement, pour retrouver le nouveau ensuite
    const paiementsAvant = await get(`/invoices/${invoiceId}/payments`);
    const refsAvant = new Set(
      (Array.isArray(paiementsAvant) ? paiementsAvant : []).map((p) => p.ref)
    );

    const invoice = await get(`/invoices/${invoiceId}`);

    const body = {
      datepaye: datepayeUnix,
      paymentid,
      accountid: accountId,
      closepaidinvoices: "yes",
      arrayofamounts: {
        [invoiceId]: {
          amount: String(montantPaye),
          multicurrency_amount: "",
        },
      },
    };

    await post("/invoices/paymentsdistributed", body);



    return {
      success: true,
      invoiceId,
      numFacture: invoice.ref,
      montantPaye,
      remiseMontant,
      montant,
      paymentRef,
    };

  } catch (error) {
    console.error(
      "Erreur paiement :",
      error.response?.data || error.message
    );
    // On propage l'erreur pour que l'appelant sache que le paiement a échoué
    throw error;
  }
}




/**
 * Récupère le reste à payer d'une facture Dolibarr.
 *
 * On utilise en priorité le champ `remaintopay` renvoyé par l'API
 * (c'est celui que Dolibarr calcule lui-même). Si ce champ n'est pas
 * présent selon la version de l'API, on retombe sur un calcul manuel
 * total_ttc - total déjà réglé.
 *
 * @param {number} invoiceId
 */
async function getResteAPayer(invoiceId) {
  const invoice = await get(`/invoices/${invoiceId}`);

  if (invoice.remaintopay !== undefined && invoice.remaintopay !== null) {
    return {
      invoice,
      resteAPayer: Number(invoice.remaintopay),
    };
  }

  // Fallback si l'API ne renvoie pas remaintopay
  const totalTTC = Number(invoice.total_ttc || 0);
  const dejaPaye = Number(invoice.total_paid ?? invoice.totalpaid ?? 0);

  return {
    invoice,
    resteAPayer: totalTTC - dejaPaye,
  };
}

export async function payInvoiceReticente(
    invoiceId,
    amount,
    accountId,
    intervalle,
    date_debut_paiement,
    nombre_paiement,
    paymentCode = "LIQ"
) {

    try {

        const paymentid = await getPaymentTypeId(paymentCode);

        const montant_a_payer =
            Number(amount) / Number(nombre_paiement);

        let date = new Date(date_debut_paiement);

        const rules = await getDiscountRules();

        for (let i = 0; i < Number(nombre_paiement); i++) {

            // Reste à payer actuel de la facture (vérifié à chaque échéance,
            // au cas où un autre paiement aurait été fait entre-temps)
            const { invoice, resteAPayer } = await getResteAPayer(invoiceId);

            console.log(`Échéance ${i + 1}/${nombre_paiement} - reste à payer :`, resteAPayer);

            if (resteAPayer <= 0) {
                console.log(
                    `Facture ${invoiceId} déjà entièrement payée, arrêt des paiements récurrents.`
                );
                break;
            }

            // On ne paie jamais plus que ce qu'il reste à payer
            const montant = Math.min(montant_a_payer, resteAPayer);

            // Nombre de jours entre la date de facture et la date de CETTE échéance
            const dateFacture = new Date(invoice.date * 1000);
            dateFacture.setHours(0, 0, 0, 0);

            const dateEcheance = new Date(date);
            dateEcheance.setHours(0, 0, 0, 0);

            const days = Math.round(
                (dateEcheance - dateFacture) /
                (1000 * 60 * 60 * 24)
            );

            const rule = rules.find(r => {

                const min = Number(r.min_days);

                const max =
                    r.max_days == null
                        ? Infinity
                        : Number(r.max_days);

                return days >= min && days < max;

            });

            const discountPercent =
                rule
                    ? Number(rule.discount_percent)
                    : 0;

            // Remise calculée sur le montant de CETTE échéance, pas sur le total
            const remiseMontant =
                montant * discountPercent / 100;


            const tokony_ampidirina = montant - remiseMontant;

            console.log({
                echeance: i + 1,
                days,
                discountPercent,
                montant,
                remiseMontant
            });

            // refs existants AVANT ce paiement, pour retrouver le nouveau ensuite
            const paiementsAvant = await get(`/invoices/${invoiceId}/payments`);
            const refsAvant = new Set(
                (Array.isArray(paiementsAvant) ? paiementsAvant : []).map((p) => p.ref)
            );

            const body = {

                datepaye:
                    Math.floor(date.getTime() / 1000),

                paymentid,

                accountid: Number(accountId),

                closepaidinvoices: "yes",

                arrayofamounts: {

                    [invoiceId]: {

                        amount: String(montant),

                        multicurrency_amount: ""

                    }

                }

            };

            console.log("Paiement envoyé :", body);

            await post(
                "/invoices/paymentsdistributed",
                body
            );

            const paymentRef = await getNewPaymentRef(invoiceId, refsAvant);

            await createAvecRemise({
                invoice_id: invoiceId,
                num_facture: invoice.ref,
                montant: tokony_ampidirina,
                remise_montant: remiseMontant,
                payment_ref: paymentRef
            });

            date.setDate(
                date.getDate() + Number(intervalle)
            );

        }


    } catch(error) {

        console.error(
            "Erreur paiement récurrent :",
            error.response?.data || error.message
        );

    }
}

/**
 * Répartit un montant total en `n` échéances, en centimes exacts,
 * pour éviter les erreurs d'arrondi (ex: 100 / 3 = 33.33 * 3 = 99.99).
 * Le reliquat d'arrondi est ajouté à la dernière échéance.
 *
 * @param {number} amount - montant total à répartir
 * @param {number} nombre_paiement - nombre d'échéances
 * @returns {number[]} tableau de montants (un par échéance), somme == amount
 */
function computeMontantsEcheances(amount, nombre_paiement) {
  const n = Number(nombre_paiement);
  const totalCentimes = Math.round(Number(amount) * 100);

  const baseCentimes = Math.floor(totalCentimes / n);
  const resteCentimes = totalCentimes - baseCentimes * n;

  const montants = new Array(n).fill(baseCentimes);
  // On distribue le reliquat (quelques centimes) sur les dernières échéances
  for (let i = 0; i < resteCentimes; i++) {
    montants[n - 1 - i] += 1;
  }

  return montants.map((c) => c / 100);
}















export async function payInvoiceReticentePlusieursFatures(
    invoiceIds,
    amount,
    accountId,
    intervalle,
    date_debut_paiement,
    nombre_paiement,
    paymentCode = "LIQ"
) {
    try {
        const paymentid = await getPaymentTypeId(paymentCode);
 
        // Répartition exacte en centimes sur les échéances
        const montantsEcheances = computeMontantsEcheances(amount, nombre_paiement);
 
        let date = new Date(date_debut_paiement);
 
        const rules = await getDiscountRules();
 
        for (let i = 0; i < Number(nombre_paiement); i++) {
 
            // Reste à payer actuel de chaque facture, récupéré à chaque
            // échéance (au cas où d'autres paiements auraient eu lieu entre-temps)
            const facturesInfo = await Promise.all(
                invoiceIds.map((id) => getResteAPayer(id))
            );
 
            // Tri par date de création de facture croissante (la plus
            // ancienne d'abord) : on rembourse d'abord la plus ancienne
            facturesInfo.sort((a, b) => a.invoice.date - b.invoice.date);
 
            let resteADistribuer = montantsEcheances[i];
            const arrayofamounts = {};
            const remisesAEnregistrer = []; // { invoice, montant, remiseMontant }
            const refsAvantParFacture = {};
 
            const dateEcheance = new Date(date);
            dateEcheance.setHours(0, 0, 0, 0);
 
            for (const { invoice, resteAPayer } of facturesInfo) {
 
                if (resteADistribuer <= 0) break;
                if (resteAPayer <= 0) continue; // facture déjà payée, on saute
 
                const montant = Math.min(resteADistribuer, resteAPayer);
 
                // Remise calculée sur le montant réellement affecté à
                // CETTE facture pour CETTE échéance
                const dateFacture = new Date(invoice.date * 1000);
                dateFacture.setHours(0, 0, 0, 0);
 
                const days = Math.round(
                    (dateEcheance - dateFacture) /
                    (1000 * 60 * 60 * 24)
                );
 
                const rule = rules.find(r => {
                    const min = Number(r.min_days);
                    const max = r.max_days == null ? Infinity : Number(r.max_days);
                    return days >= min && days < max;
                });
 
                const discountPercent = rule ? Number(rule.discount_percent) : 0;
                const remiseMontant = montant * discountPercent / 100;
 
                console.log({
                    echeance: i + 1,
                    invoiceId: invoice.id,
                    ref: invoice.ref,
                    days,
                    discountPercent,
                    montant,
                    remiseMontant
                });
 
                // refs existants AVANT paiement pour CETTE facture
                const paiementsAvant = await get(`/invoices/${invoice.id}/payments`);
                refsAvantParFacture[invoice.id] = new Set(
                    (Array.isArray(paiementsAvant) ? paiementsAvant : []).map((p) => p.ref)
                );
 
                arrayofamounts[invoice.id] = {
                    amount: String(montant),
                    multicurrency_amount: "",
                };
 
                remisesAEnregistrer.push({ invoice, montant, remiseMontant  });
 
                resteADistribuer -= montant;
            }
 
            if (Object.keys(arrayofamounts).length === 0) {
                console.log(
                    `Échéance ${i + 1} : plus aucune facture à payer, arrêt.`
                );
                break;
            }
 
            const body = {
                datepaye: Math.floor(date.getTime() / 1000),
                paymentid,
                accountid: Number(accountId),
                closepaidinvoices: "yes",
                arrayofamounts,
            };
 
            console.log(`Paiement échéance ${i + 1} envoyé :`, body);
 
            await post("/invoices/paymentsdistributed", body);
 
            // Les paiements Dolibarr sont créés : on connaît maintenant
            // leurs refs réels, on peut enregistrer les remises correctement
            for (const { invoice, montant, remiseMontant } of remisesAEnregistrer) {

              const tokony_alefa = montant - remiseMontant;
                const paymentRef = await getNewPaymentRef(
                    invoice.id,
                    refsAvantParFacture[invoice.id]
                );
 
                await createAvecRemise({
                    invoice_id: invoice.id,
                    num_facture: invoice.ref,
                    montant: tokony_alefa,
                    remise_montant: remiseMontant,
                    payment_ref: paymentRef,
                });
            }
 
            date.setDate(date.getDate() + Number(intervalle));
        }
 
    } catch (error) {
        console.error(
            "Erreur paiement récurrent multi-factures :",
            error.response?.data || error.message
        );
    }
}






/**
 * Fonction interne : résout, pour chaque paiement d'une facture, son
 * vrai id numérique Dolibarr (via /paiements) à partir de sa ref
 * (utilisée comme "id" d'affichage dans getInvoicePayments).
 * N'est utilisée QUE par la suppression, jamais par l'affichage.
 */
async function getIdReelParRef(ref) {
  if (!ref) return null;
  try {
    const result = await get(`/paiements?sqlfilters=(ref:=:'${ref}')`);
    if (Array.isArray(result) && result.length > 0) {
      return result[0].id;
    }
  } catch (err) {
    console.error(
      `Erreur récupération id réel pour ref=${ref}`,
      err.response?.data || err.message
    );
  }
  return null;
}
 
async function getPaiementsAvecIdReel(invoiceId) {
  const payments = await get(`/invoices/${invoiceId}/payments`);
  if (!Array.isArray(payments)) return [];
 
  const enrichis = await Promise.all(
    payments.map(async (payment) => ({
      ref: payment.ref,
      realId: await getIdReelParRef(payment.ref),
      dateRaw: payment.date ? new Date(payment.date) : null,
    }))
  );
 
  return enrichis.filter((p) => p.realId !== null);
}


export async function supprimer_paiement(id) {
  return await remove(`/paiements/${id}`);
}



/**
 * @param {number} invoiceId
 * @param {string} ref - la valeur "id" telle qu'utilisée dans getInvoicePayments (= payment.ref)
 */
export async function supprimerPaiementEtSuivants(invoiceId, ref) {
  const paiements = await getPaiementsAvecIdReel(invoiceId);
 
  const cible = paiements.find((p) => p.ref === ref);
  if (!cible) {
    throw new Error(`Paiement ${ref} introuvable pour la facture ${invoiceId}`);
  }
 
  const aSupprimer = paiements
    .filter((p) => p.dateRaw && cible.dateRaw && p.dateRaw >= cible.dateRaw)
    .sort((a, b) => b.dateRaw - a.dateRaw);
 
  const supprimes = [];
  const echecs = [];
 
  for (const p of aSupprimer) {
    try {
      await supprimer_paiement(p.realId);
 
      // Nettoie aussi la/les remises liées à ce paiement (best-effort :
      // un échec ici ne doit pas remonter comme un échec de suppression
      // du paiement lui-même, mais on le signale en console).
      try {
        await deleteAvecRemiseByNum();


      } catch (remiseError) {
        console.error(
          `Remise liée au paiement ${p.ref} non supprimée`,
          remiseError.response?.data || remiseError.message
        );
      }
 
      supprimes.push(p.ref);
    } catch (error) {
      echecs.push({ ref: p.ref, error: error.response?.data || error.message });
      break;
    }
  }
 
  return { supprimes, echecs };
}





    





export async function remboursement(invoiceId,
    paymentCode = "LIQ", daterembousement) {
    const invoice = await get(`/invoices/${invoiceId}`);

    const accounts = await getBankAccounts();

    const remisesParFactures = await getRemisesParInvoiceIdandDate(invoiceId, daterembousement);

    const montant_remises = remisesParFactures.reduce(
        (acc, r) => acc + Number(r.remise_montant || 0),
        0
    );

    const montant_dans_facture = remisesParFactures.reduce(
        (acc, r) => acc + Number(r.montant || 0),
        0
    );





    const alefa_remboursement = montant_remises + montant_dans_facture;


    await createRemboursement({
        invoice_id: invoice.id,
        montant: alefa_remboursement,
        daterembousement:daterembousement
    });

    

    const compte = await findOrCreateBankAccount(accounts, COMPTE_REMBOURSEMENT);

    const accountId = compte.id;

    const paiements = await getPaiementsAvecIdReel(invoiceId);

    console.log(paiements);

    if (paiements.length === 0) {
        throw new Error(`aucun paiement`);
    }

    console.log(remisesParFactures);

      for (const p of paiements) {
        try {
          await supprimer_paiement(p.realId);

          console.log("suppression mandeha");
    
          // Nettoie aussi la/les remises liées à ce paiement (best-effort :
          // un échec ici ne doit pas remonter comme un échec de suppression
          // du paiement lui-même, mais on le signale en console).
          // try {
          await deleteAvecRemiseByInvoice(invoiceId);
          console.log("mandeha koa ");
          // } catch (remiseError) {
          //   console.error(
          //     `Remise liée au paiement ${p.ref} non supprimée`,
          //     remiseError.response?.data || remiseError.message
          //   );
          // }
    
          // supprimes.push(p.ref);
        } catch (error) {
          console.log(error);
        }
 
      }
        const paymentid = await getPaymentTypeId(paymentCode);

        const now = new Date();
        const datepayeUnix = Math.floor(now.getTime() / 1000);

        // const montantPaye = toNumber(amount);
        // const remiseMontant = montantPaye * discountPercentReel / 100;

        const body = {
          datepaye: datepayeUnix,
          paymentid,
          accountid: accountId,
          closepaidinvoices: "yes",
          arrayofamounts: {
            [invoiceId]: {
              amount: String(montant_remises),
              multicurrency_amount: "",
            },
          },
        };

        

        await post("/invoices/paymentsdistributed", body);

}




export async function annulerRemboursment(invoiceId,
    montant,
    paymentCode = "LIQ", dateAnnulation
) {
    const invoice = await get(`/invoices/${invoiceId}`);

    const accounts = await getBankAccounts();

    const remisesParFactures = await getRemisesParInvoiceIdandDate(invoiceId, dateAnnulation);


    const remboursements = await getRemboursements();

    const montant_remises = remisesParFactures.reduce(
        (acc, r) => acc + Number(r.remise_montant || 0),
        0
    );

    const montant_dans_facture = remisesParFactures.reduce(
        (acc, r) => acc + Number(r.montant || 0),
        0
    );





    const alefa_remboursement = montant_remises + montant_dans_facture;


    await createRemboursement({
        invoice_id: invoice.id,
        montant: alefa_remboursement,
        dateAnnulation:dateAnnulation
    });

    

    const compte = await findOrCreateBankAccount(accounts, COMPTE_REMBOURSEMENT);

    const accountId = compte.id;

    const paiements = await getPaiementsAvecIdReel(invoiceId);

    console.log(paiements);

    if (paiements.length === 0) {
        throw new Error(`aucun paiement`);
    }

    console.log(remisesParFactures);

      for (const p of paiements) {
        try {
          await supprimer_paiement(p.realId);

          console.log("suppression mandeha");
    
          // Nettoie aussi la/les remises liées à ce paiement (best-effort :
          // un échec ici ne doit pas remonter comme un échec de suppression
          // du paiement lui-même, mais on le signale en console).
          // try {
          await deleteAvecRemiseByInvoice(invoiceId);
          console.log("mandeha koa ");


          // } catch (remiseError) {
          //   console.error(
          //     `Remise liée au paiement ${p.ref} non supprimée`,
          //     remiseError.response?.data || remiseError.message
          //   );
          // }
    
          // supprimes.push(p.ref);
        } catch (error) {
          console.log(error);
        }
 
      }

        const paymentid = await getPaymentTypeId(paymentCode);

        const now = new Date();
        const datepayeUnix = Math.floor(now.getTime() / 1000);

        // const montantPaye = toNumber(amount);
        // const remiseMontant = montantPaye * discountPercentReel / 100;



        



        const body = {
          datepaye: datepayeUnix,
          paymentid,
          accountid: accountId,
          closepaidinvoices: "yes",
          arrayofamounts: {
            [invoiceId]: {
              amount: String(montant_remises),
              multicurrency_amount: "",
            },
          },
        };

        

        await post("/invoices/paymentsdistributed", body);

    
  
 
}




/**
 * Annule un remboursement : effectue un paiement simple sur la facture
 * pour le montant du remboursement, sans recalcul de remise ni logique
 * complexe (contrairement à payInvoice / payInvoiceReticente).
 *
 * @param {number} invoiceId
 * @param {number|string} montant
 * @param {string} paymentCode
 */
export async function annulerRemboursementSimple(
    invoiceId,
    montant,
    paymentCode = "LIQ"
) {
  try {
    const paymentid = await getPaymentTypeId(paymentCode);

    const accounts = await getBankAccounts();
    const compte = await findOrCreateBankAccount(accounts, COMPTE_REMBOURSEMENT);
    const accountId = compte.id;

    const now = new Date();
    const datepayeUnix = Math.floor(now.getTime() / 1000);

    const montantPaye = toNumber(montant);

    if (!montantPaye || montantPaye <= 0) {
      throw new Error(
        `Montant invalide pour l'annulation du remboursement : "${montant}"`
      );
    }

    const body = {
      datepaye: datepayeUnix,
      paymentid,
      accountid: accountId,
      closepaidinvoices: "no",
      arrayofamounts: {
        [invoiceId]: {
          amount: String(montantPaye),
          multicurrency_amount: "",
        },
      },
    };

    console.log(
      "🔥 Body envoyé pour annulation remboursement :",
      JSON.stringify(body, null, 2)
    );

    await post("/invoices/paymentsdistributed", body);

    return {
      success: true,
      invoiceId,
      montant: montantPaye,
    };

  } catch (error) {
    console.error(
      "Erreur annulation remboursement :",
      error.response?.data || error.message
    );
    throw error;
  }
}