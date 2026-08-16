import { get, post } from "./api";

/**
 * Échappe une valeur pour l'utiliser dans un sqlfilters Dolibarr
 */
const escapeSql = (value) => String(value).replace(/'/g, "\\'");

/**
 * Recherche un tiers par son code client
 * @param {string} codeClient
 * @returns {Object|null}
 */
export async function findThirdpartyByCode(codeClient) {
  if (!codeClient) return null;

  try {
    const result = await get("/thirdparties", {
      sqlfilters: `(t.code_client:=:'${escapeSql(codeClient)}')`,
      limit: 1,
    });

    if (Array.isArray(result) && result.length > 0) {
      return result[0];
    }

    return null;
  } catch (error) {
    // Dolibarr renvoie une 404 quand sqlfilters ne trouve aucun résultat :
    // ce n'est pas une erreur, ça veut juste dire "le tiers n'existe pas".
    if (error.response?.status === 404) {
      return null;
    }

    console.error("Erreur recherche tiers :", error);
    throw error;
  }
}

/**
 * Création d'un tiers client
 * @param {Object} client
 * @returns {number} socid
 */
export async function createThirdparty(client) {
  try {
    const body = {
      name: client.nom_client,
      client: 1,
      code_client: client.code_client,

      // Facultatif
      fournisseur: 0,
      status: 1,
    };

    return await post("/thirdparties", body);
  } catch (error) {
    console.error("Erreur création tiers :", error);
    throw error;
  }
}

/**
 * Retourne le socid du client.
 * Si le client n'existe pas il est créé automatiquement.
 *
 * @param {Object} params
 * @returns {number}
 */
export async function getOrCreateThirdparty({ code_client, nom_client }) {
  const existing = await findThirdpartyByCode(code_client);

  if (existing) {
    console.log(`Client ${code_client} trouvé (id=${existing.id})`);
    return existing.id;
  }

  console.log(`Création du client ${code_client}`);

  return await createThirdparty({ code_client, nom_client });
}

/**
 * Liste de tous les tiers
 */
export async function getThirdparties() {
  return await get("/thirdparties", {
    sortfield: "rowid",
    sortorder: "ASC",
    limit: 1000,
  });
}


/**
 * Recherche un tiers par son nom
 */
export async function findThirdpartyByName(name) {
  if (!name?.trim()) return null;

  try {
    const result = await get("/thirdparties", {
      sqlfilters: `(t.nom:=:'${escapeSql(name.trim())}')`,
      limit: 1,
    });

    return Array.isArray(result) && result.length ? result[0] : null;
  } catch (error) {
    if (error.response?.status === 404) {
      return null;
    }

    throw error;
  }
}

/**
 * Connexion ou inscription automatique
 */
export async function loginOrRegister(name) {
  const client = await findThirdpartyByName(name);

  if (client) {
    return client;
  }

  const code = `CLI-${Date.now()}`;

  const id = await createThirdparty({
    code_client: code,
    nom_client: name,
  });

  return {
    id,
    name,
    code_client: code,
  };
}