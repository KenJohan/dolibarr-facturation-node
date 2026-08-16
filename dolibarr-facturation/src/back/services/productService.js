import { get, post } from "./api";

/**
 * Échappe une valeur pour l'utiliser dans un sqlfilters Dolibarr
 */
const escapeSql = (value) => String(value).replace(/'/g, "\\'");

/**
 * Recherche un produit par sa référence
 * @param {string} ref
 * @returns {Object|null}
 */
export async function findProductByRef(ref) {
  if (!ref) return null;

  try {
    const result = await get("/products", {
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

    console.error("Erreur recherche produit :", error);
    throw error;
  }
}

/**
 * Création d'un produit
 * @param {Object} produit
 * @returns {number} id du produit
 */
export async function createProduct(produit) {
  try {
    const body = {
      ref: produit.ref_produit,
      label: produit.produit,

      // Produit vendu
      status: 1,

      // Prix HT
      price: Number(String(produit.pu_hors_Taxe).replace(",", ".")),

      // TVA
      tva_tx: parseFloat(
        String(produit.taxe).replace("%", "").replace(",", ".")
      ),

      // Type : 0 = produit, 1 = service
      type: 0,
    };

    return await post("/products", body);
  } catch (error) {
    console.error("Erreur création produit :", error);
    throw error;
  }
}

/**
 * Retourne l'id du produit.
 * Si le produit n'existe pas il est créé automatiquement.
 */
export async function getOrCreateProduct({
  ref_produit,
  produit,
  pu_hors_Taxe,
  taxe,
}) {
  const existing = await findProductByRef(ref_produit);

  if (existing) {
    console.log(`Produit ${ref_produit} trouvé (id=${existing.id})`);
    return existing.id;
  }

  console.log(`Création du produit ${ref_produit}`);

  return await createProduct({ ref_produit, produit, pu_hors_Taxe, taxe });
}

/**
 * Tous les produits
/**
 * Tous les produits
 */
export async function getProducts() {
  const products = await get("/products", {
    sortfield: "rowid",
    sortorder: "ASC",
    limit: 1000,
  });

  return products.map((p) => ({
    id: p.id,
    ref: p.ref,
    label: p.label,
    description: p.description || "",
    price: Number(p.price ?? p.price_ttc ?? 0),
    stock: Number(p.stock_reel ?? p.stock ?? 0),
    image: p.photo || null,
    tva: Number(p.tva_tx ?? 0),
    status: p.status,
  }));
}