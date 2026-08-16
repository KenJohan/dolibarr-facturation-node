import { get, post, put } from "./api";
import { getOrCreateProduct } from "./productService";

/**
 * Échappe une valeur pour l'utiliser dans un sqlfilters Dolibarr
 */
const escapeSql = (value) => String(value).replace(/'/g, "\\'");

/**
 * jj/mm/aaaa -> timestamp Unix (attendu par l'API Dolibarr)
 */
const toDolibarrDate = (dateStr) => {
  if (!dateStr) return null;

  const [d, m, y] = dateStr.split("/");
  const timestamp = new Date(`${y}-${m}-${d}`).getTime();

  if (Number.isNaN(timestamp)) return null;

  return Math.floor(timestamp / 1000);
};

/**
 * "14,50%" ou "20%" -> 14.5 / 20
 */
const parsePercent = (str) => {
  if (!str) return 0;
  return parseFloat(String(str).replace("%", "").replace(",", ".")) || 0;
};

/**
 * "1 234,50" -> 1234.5
 */
const parseNumber = (str) => {
  if (!str) return 0;
  return (
    parseFloat(String(str).replace(/\s/g, "").replace(",", ".")) || 0
  );
};

/**
 * Recherche une facture par sa référence
 * @param {string} ref
 * @returns {Object|null}
 */
export async function findInvoiceByRef(ref) {
  if (!ref) return null;

  try {
    const result = await get("/invoices", {
      sqlfilters: `(t.ref:=:'${escapeSql(ref)}')`,
      limit: 1,
    });

    if (Array.isArray(result) && result.length > 0) {
      return result[0];
    }

    return null;
  } catch (error) {
    if (error.response?.status === 404) {
      return null;
    }

    console.error("Erreur recherche facture :", error);
    throw error;
  }
}

/**
 * Création d'une facture
 * @param {Object} facture
 * @param {number} socid
 * @returns {number} id de la facture
 */
export async function createInvoice(facture, socid) {
  try {
    const body = {
      ref: facture.num_facture,
      socid,
      date: toDolibarrDate(facture.date_facture),
      date_lim_reglement: toDolibarrDate(facture.date_limite_reglement),
    };

    return await post("/invoices", body);
  } catch (error) {
    console.error("Erreur création facture :", error);
    throw error;
  }
}

/**
 * Ajoute une ligne à une facture
 * @param {number} invoiceId
 * @param {Object} ligne
 * @param {number} fk_product
 */
export async function addInvoiceLine(invoiceId, ligne, fk_product) {
  try {
    const body = {
      fk_product: fk_product || 0,
      desc: ligne.produit,
      qty: parseNumber(ligne.quantite),
      subprice: parseNumber(ligne.pu_hors_Taxe),
      tva_tx: parsePercent(ligne.taxe),
      remise_percent: parsePercent(ligne.remise) || 0,
    };

    return await post(`/invoices/${invoiceId}/lines`, body);
  } catch (error) {
    console.error(
      `Erreur ajout ligne (facture ${invoiceId}) :`,
      error
    );
    throw error;
  }
}

/**
 * Valide une facture (obligatoire avant tout paiement).
 * Tant qu'une facture reste en brouillon (fk_statut = 0), Dolibarr
 * ne calcule pas de "reste à payer" exploitable par l'API paiement,
 * ce qui provoque l'erreur "TotalAmountEmpty" côté /invoices/{id}/payments
 * ou /invoices/paymentsdistributed.
 *
 * @param {number} invoiceId
 * @returns {Object} la facture validée
 */
export async function validateInvoice(invoiceId) {
  try {
    return await post(`/invoices/${invoiceId}/validate`, {
      idwarehouse: 0,
      notrigger: 0,
    });
  } catch (error) {
    // Si la facture est déjà validée, Dolibarr renvoie une erreur 304
    // ("Error nothing done. May be object is already validated").
    // On ne considère pas ça comme un échec bloquant.
    const message =
      error.response?.data?.error?.message || error.message || "";

    if (error.response?.status === 304 || /already validated/i.test(message)) {
      console.warn(`Facture ${invoiceId} déjà validée, on continue.`);
      return null;
    }

    console.error(`Erreur validation facture ${invoiceId} :`, error);
    throw error;
  }
}

/**
 * Importe les factures et leurs lignes de détail, puis les valide.
 *
 * @param {Array} facturesCsv - lignes du fichier factures
 * @param {Array} detailsCsv - lignes du fichier détail des factures
 * @param {Object} thirdpartyMap - { code_client: socid }
 * @returns {{ invoiceMap: Object, detailMap: Object, report: Array }}
 *   - invoiceMap : { num_facture: invoiceId }
 *   - detailMap  : { ref_detail: num_facture } (utile pour l'import des paiements)
 *   - report     : détail succès/erreur par facture
 */
export async function importInvoicesWithLines(
  facturesCsv,
  detailsCsv,
  thirdpartyMap
) {
  const invoiceMap = {};
  const detailMap = {};
  const report = [];

  for (const facture of facturesCsv) {
    const numFacture = facture.num_facture;

    try {
      const socid = thirdpartyMap[facture.code_client];

      if (!socid) {
        throw new Error(
          `Client '${facture.code_client}' introuvable ou non créé`
        );
      }

      const invoiceId = await createInvoice(facture, socid);
      invoiceMap[numFacture] = invoiceId;

      const lignes = detailsCsv.filter(
        (l) => l.num_facture === numFacture
      );

      for (const ligne of lignes) {
        const fk_product = await getOrCreateProduct({
          ref_produit: ligne.ref_produit,
          produit: ligne.produit,
          pu_hors_Taxe: ligne.pu_hors_Taxe,
          taxe: ligne.taxe,
        });

        await addInvoiceLine(invoiceId, ligne, fk_product);

        if (ligne.ref_detail) {
          detailMap[ligne.ref_detail] = numFacture;
        }
      }

      // Étape indispensable : sans validation, la facture reste en
      // brouillon et aucun paiement ne pourra lui être appliqué.
      await validateInvoice(invoiceId);

      report.push({
        ref: numFacture,
        status: "success",
        invoiceId,
        lignes: lignes.length,
      });
    } catch (error) {
      report.push({
        ref: numFacture,
        status: "error",
        message: error.response?.data?.error?.message || error.message,
      });
    }
  }

  return { invoiceMap, detailMap, report };
}

/**
 * Toutes les factures
 */
export async function getInvoices() {
  return await get("/invoices", {
    sortfield: "rowid",
    sortorder: "ASC",
    limit: 1000,
  });
}



/**
 * Création facture depuis panier FrontOffice
 */
export async function createInvoiceFromCart({

    socid,
    cart,
    discountPercent = 0,
    paymentDays = 0

}) {

    try {
        // Création facture
        const invoiceId = await post(
            "/invoices",
            {
                socid,
                date:
                    Math.floor(
                        Date.now()/1000
                    ),
                note_public:
                    `Commande web - remise ${discountPercent}%`,
                date_lim_reglement:
                    Math.floor(
                        (
                            Date.now()
                            +
                            paymentDays *
                            86400000
                        )
                        /
                        1000
                    )
            }
        );
        // Ajout lignes produits

        for(const item of cart){
            await post(
                `/invoices/${invoiceId}/lines`,
                {
                    fk_product:item.id,
                    desc:item.label,
                    qty:Number(item.qty),
                    subprice:
                        Number(item.price),
                    tva_tx:
                        Number(item.tva || 0)
                }
            );
        }

        // Appliquer remise globale facture
        if(discountPercent > 0){
            await put(
                `/invoices/${invoiceId}`,
                {
                    remise_percent:
                        discountPercent
                }
            );
        }
        // Validation
        await validateInvoice(invoiceId);
        return invoiceId;
    } catch(error){
        console.error(
            "Erreur création facture panier :",
            error
        );
        throw error;
    }

}

export async function getInvoice(id){
    return await get(
        `/invoices/${id}`
    );

}


export async function getClientInvoices(clientId) {
  return await get("/invoices", {
    sqlfilters: `(t.fk_soc:=:'${clientId}')`,
    sortfield: "t.datef",
    sortorder: "DESC",
    limit: 1000,
  });
}


/**
 * Récupère une facture avec ses lignes
 * (Dolibarr inclut normalement les lignes dans l'objet facture via `lines`,
 * mais on garde un fallback dédié au cas où)
 */
export async function getInvoiceLines(invoiceId) {
  return await get(`/invoices/${invoiceId}/lines`);
}


/**
 * Repasse une facture validée en brouillon.
 * ⚠️ Dolibarr refuse cette action si la facture a le moindre paiement
 * enregistré (même partiel) — uniquement possible sur facture à 0 payé.
 */
export async function reopenInvoiceToDraft(invoiceId) {
  try {
    return await post(`/invoices/${invoiceId}/settodraft`, {
      idwarehouse: 0,
    });
  } catch (error) {
    const message =
      error.response?.data?.error?.message || error.message || "";

    // Si la facture est déjà en brouillon, Dolibarr renvoie 304
    // ("nothing done") — ce n'est pas un échec bloquant.
    if (error.response?.status === 304 || /already/i.test(message)) {
      console.warn(`Facture ${invoiceId} déjà en brouillon, on continue.`);
      return null;
    }

    console.error(`Erreur réouverture facture ${invoiceId} :`, error);
    throw error;
  }
}


/**
 * Modifie une ligne de facture existante (prix, TVA, etc.)
 * Ne fonctionne que si la facture est en brouillon.
 */
export async function updateInvoiceLine(invoiceId, lineId, data) {
  try {
    return await put(`/invoices/${invoiceId}/lines/${lineId}`, data);
  } catch (error) {
    console.error(
      `Erreur modification ligne ${lineId} (facture ${invoiceId}) :`,
      error
    );
    throw error;
  }
}


/**
 * Flux complet de modification :
 * brouillon -> mise à jour des lignes -> revalidation
 */
export async function updateInvoiceAndRevalidate(invoiceId, updatedLines) {

  // 1 - Repasser en brouillon (échoue si un paiement existe déjà)
  await reopenInvoiceToDraft(invoiceId);

  // 2 - Mettre à jour chaque ligne modifiée
  //     On renvoie TOUS les champs de la ligne, pas juste ceux modifiés,
  //     sinon Dolibarr réinitialise qty/desc/remise à 0 côté PUT.
  for (const line of updatedLines) {
    await updateInvoiceLine(invoiceId, line.id, {
      desc: line.desc,
      qty: line.qty,
      subprice: line.subprice,
      tva_tx: line.tva_tx,
      remise_percent: line.remise_percent ?? 0,
    });
  }

  // 3 - Revalider la facture
  await validateInvoice(invoiceId);

  return invoiceId;
}