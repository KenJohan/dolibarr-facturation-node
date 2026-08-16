import Papa from "papaparse";

/**
 * Parse un fichier CSV en tableau d'objets (une entrée par ligne, clés = en-têtes).
 *
 * Le délimiteur est fixé à ";" (export Excel/France courant).
 * Adapte-le à "," si tes fichiers utilisent une virgule.
 *
 * @param {File} file
 * @returns {Promise<Array<Object>>}
 */
export function parseCsvFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      resolve([]);
      return;
    }

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      delimiter: "", // "" = détection automatique (virgule ou point-virgule)
      transformHeader: (header) =>
        header.replace(/^\uFEFF/, "").trim(), // enlève le BOM Excel + espaces
      transform: (value) => (typeof value === "string" ? value.trim() : value),
      complete: (results) => {
        if (results.errors?.length > 0) {
          console.warn(
            `Avertissements de parsing pour ${file.name} :`,
            results.errors
          );
        }

        console.log(
          `${file.name} — colonnes détectées :`,
          results.data[0] ? Object.keys(results.data[0]) : "(fichier vide)"
        );

        resolve(results.data);
      },
      error: (error) => reject(error),
    });
  });
}