// services/resetService.js
//
// Service d'accès à l'API de reset Dolibarr.
// Centralise l'URL de base + la gestion d'erreurs pour toutes les routes /api/reset/*

import { resetAvecRemise } from "./discountRuleService"

const API_BASE_URL =
    (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) ||
    'http://localhost:3001'

/**
 * Appelle une route de reset Dolibarr en DELETE.
 * @param {string} endpoint - ex: '/api/reset/all'
 * @returns {Promise<object>} la réponse JSON de l'API
 * @throws {Error} si la requête échoue ou si l'API renvoie success: false
 */
async function callReset(endpoint) {
    let response
    try {
        response = await fetch(`${API_BASE_URL}${endpoint}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
        })
    } catch (networkErr) {
        throw new Error(`Impossible de contacter le serveur (${networkErr.message})`)
    }

    let data
    try {
        data = await response.json()
    } catch {
        throw new Error(`Réponse invalide du serveur (statut ${response.status})`)
    }

    if (!response.ok || !data.success) {
        throw new Error(data.error || `Erreur serveur (statut ${response.status})`)
    }

    return data
}

/** Reset complet : factures, taxes, salaires, banque, comptabilité */
export function resetAll() {
    resetAvecRemise();
    return callReset('/api/reset/all')
}

/** Reset ciblé par module, si besoin ailleurs dans l'app */
export function resetFactures() {
    return callReset('/api/reset/factures')
}

export function resetTaxes() {
    return callReset('/api/reset/taxes')
}

export function resetSalaires() {
    return callReset('/api/reset/dolibarr')
}

export function resetBanque() {
    return callReset('/api/reset/banque')
}

export function resetComptabilite() {
    return callReset('/api/reset/comptabilite')
}