// Fuseau horaire de référence de l'entreprise (Madagascar = UTC+3, sans DST).
// Dolibarr stocke ses timestamps comme "minuit dans ce fuseau", pas minuit UTC.
export const COMPANY_UTC_OFFSET_HOURS = 3;

/**
 * Convertit un timestamp Unix Dolibarr en date calendaire "pure" (YYYY-MM-DD),
 * en tenant compte du fait que le timestamp encode minuit en UTC+offset,
 * et non minuit UTC.
 */
export function dolibarrTimestampToISODate(unixTimestamp) {
  const shifted = new Date(
    (unixTimestamp + COMPANY_UTC_OFFSET_HOURS * 3600) * 1000
  );
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Idem, mais retourne un objet Date (minuit UTC du jour calendaire correct).
 * Utile pour faire des calculs de différence de jours.
 */
export function dolibarrTimestampToDateOnly(unixTimestamp) {
  const shifted = new Date(
    (unixTimestamp + COMPANY_UTC_OFFSET_HOURS * 3600) * 1000
  );
  return new Date(Date.UTC(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth(),
    shifted.getUTCDate()
  ));
}