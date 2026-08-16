import axios from "axios";

/**
 * URL de l'API REST Dolibarr
 * Défini dans .env à la racine du projet :
 * VITE_DOLIBARR_API_URL=http://localhost/dolibarr/htdocs/api/index.php
 */
const BASE_URL = import.meta.env.VITE_DOLIBARR_API_URL;

/**
 * Clé API Dolibarr
 * Défini dans .env à la racine du projet :
 * VITE_DOLIBARR_API_KEY=xxxxx
 */
const API_KEY = import.meta.env.VITE_DOLIBARR_API_KEY;

if (!BASE_URL || !API_KEY) {
  throw new Error(
    "Configuration Dolibarr manquante : vérifie VITE_DOLIBARR_API_URL et VITE_DOLIBARR_API_KEY dans ton fichier .env (redémarre le serveur Vite après modification)."
  );
}

/**
 * Instance Axios
 */
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: {
    DOLAPIKEY: API_KEY,
    Accept: "application/json",
    "Content-Type": "application/json",
  },
});

/**
 * Intercepteur de requête
 */
api.interceptors.request.use(
  (config) => {
    console.log(
      `[${config.method?.toUpperCase()}] ${config.baseURL}${config.url}`
    );
    return config;
  },
  (error) => Promise.reject(error)
);

/**
 * Intercepteur de réponse
 */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error("Erreur API Dolibarr");

    if (error.response) {
      console.error("Status :", error.response.status);
      console.error("Data :", JSON.stringify(error.response.data, null, 2));
    } else {
      console.error(error.message);
    }

    return Promise.reject(error);
  }
);

/**
 * GET
 */
export const get = async (url, params = {}) => {
  const { data } = await api.get(url, { params });
  return data;
};

/**
 * POST
 */
export const post = async (url, body = {}) => {
  const { data } = await api.post(url, body);
  return data;
};

/**
 * PUT
 */
export const put = async (url, body = {}) => {
  const { data } = await api.put(url, body);
  return data;
};

/**
 * DELETE
 */
export const remove = async (url) => {
  const { data } = await api.delete(url);
  return data;
};

export default api;