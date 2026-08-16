// pages/ResetAllPage.jsx
//
// Page d'administration : reset complet des données Dolibarr.
// Action destructive irréversible → double confirmation obligatoire.

import { useState } from 'react'
import { resetAll } from '../services/resetService'

const MODULES = [
    { key: 'factures', label: 'Factures et avoirs' },
    { key: 'taxes', label: 'Taxes et dépenses spéciales' },
    { key: 'salaires', label: 'Salaires' },
    { key: 'banque', label: 'Banque et caisse' },
    { key: 'comptabilite', label: 'Comptabilité double' },
]

const CONFIRM_WORD = 'RESET'

export default function ResetAllPage() {
    const [status, setStatus] = useState('idle') // idle | confirming | loading | done | error
    const [confirmText, setConfirmText] = useState('')
    const [result, setResult] = useState(null)
    const [errorMsg, setErrorMsg] = useState('')

    const openConfirm = () => {
        setConfirmText('')
        setErrorMsg('')
        setStatus('confirming')
    }

    const cancelConfirm = () => {
        setConfirmText('')
        setStatus('idle')
    }

    const runReset = async () => {
        setStatus('loading')
        setErrorMsg('')
        try {
            const data = await resetAll()
            setResult(data)
            setStatus('done')
        } catch (err) {
            setErrorMsg(err.message)
            setStatus('error')
        }
    }

    const canConfirm = confirmText.trim().toUpperCase() === CONFIRM_WORD

    return (
        <div style={styles.page}>
            <style>{'@keyframes spin { to { transform: rotate(360deg); } }'}</style>
            <div style={styles.card}>
                <div style={styles.header}>
                    <span style={styles.dangerBadge}>Zone à risque</span>
                    <h1 style={styles.title}>Réinitialisation complète Dolibarr</h1>
                    <p style={styles.subtitle}>
                        Supprime définitivement toutes les données importées, sur les 5 modules ci-dessous.
                        Cette action ne peut pas être annulée.
                    </p>
                </div>

                <ul style={styles.moduleList}>
                    {MODULES.map((m) => (
                        <li key={m.key} style={styles.moduleItem}>
                            <span style={styles.moduleDot} />
                            {m.label}
                        </li>
                    ))}
                </ul>

                {status === 'idle' && (
                    <button style={styles.dangerButton} onClick={openConfirm}>
                        Réinitialiser toutes les données
                    </button>
                )}

                {status === 'confirming' && (
                    <div style={styles.confirmBox}>
                        <p style={styles.confirmText}>
                            Tape <strong>{CONFIRM_WORD}</strong> pour confirmer la suppression définitive.
                        </p>
                        <input
                            style={styles.input}
                            type="text"
                            value={confirmText}
                            onChange={(e) => setConfirmText(e.target.value)}
                            placeholder={CONFIRM_WORD}
                            autoFocus
                        />
                        <div style={styles.confirmActions}>
                            <button style={styles.secondaryButton} onClick={cancelConfirm}>
                                Annuler
                            </button>
                            <button
                                style={{
                                    ...styles.dangerButton,
                                    opacity: canConfirm ? 1 : 0.5,
                                    cursor: canConfirm ? 'pointer' : 'not-allowed',
                                }}
                                disabled={!canConfirm}
                                onClick={runReset}
                            >
                                Confirmer la suppression
                            </button>
                        </div>
                    </div>
                )}

                {status === 'loading' && (
                    <div style={styles.statusBox}>
                        <span style={styles.spinner} />
                        Suppression en cours, merci de patienter…
                    </div>
                )}

                {status === 'error' && (
                    <div style={styles.errorBox}>
                        <strong>Échec du reset.</strong>
                        <p style={{ margin: '6px 0 12px' }}>{errorMsg}</p>
                        <button style={styles.secondaryButton} onClick={openConfirm}>
                            Réessayer
                        </button>
                    </div>
                )}

                {status === 'done' && result && (
                    <div style={styles.successBox}>
                        <strong>Reset terminé avec succès.</strong>
                        <ResultSummary details={result.details} images={result.images_supprimees} />
                        <button style={styles.secondaryButton} onClick={() => setStatus('idle')}>
                            Fermer
                        </button>
                    </div>
                )}
            </div>
        </div>
    )
}

function ResultSummary({ details, images }) {
    if (!details) return null
    const rows = [
        ['Factures clients', details.factures?.factures_clients],
        ['Factures fournisseurs', details.factures?.factures_fournisseurs],
        ['Charges (taxes)', details.taxes?.charges],
        ['Salaires', details.salaires?.salaires],
        ['Transactions bancaires', details.banque?.transactions],
        ['Écritures comptables', details.comptabilite?.ecritures],
        ['Images supprimées', images],
    ].filter(([, v]) => v !== undefined)

    return (
        <table style={styles.table}>
            <tbody>
                {rows.map(([label, value]) => (
                    <tr key={label}>
                        <td style={styles.tdLabel}>{label}</td>
                        <td style={styles.tdValue}>{value}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    )
}

const styles = {
    page: {
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#0f1115',
        padding: 24,
        fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    },
    card: {
        width: '100%',
        maxWidth: 480,
        background: '#181b21',
        border: '1px solid #2a2e37',
        borderRadius: 12,
        padding: 28,
        color: '#e6e8ec',
    },
    header: { marginBottom: 20 },
    dangerBadge: {
        display: 'inline-block',
        fontSize: 12,
        fontWeight: 600,
        letterSpacing: 0.4,
        color: '#ff6b6b',
        background: 'rgba(255, 107, 107, 0.12)',
        border: '1px solid rgba(255, 107, 107, 0.3)',
        borderRadius: 999,
        padding: '4px 10px',
        marginBottom: 12,
    },
    title: { fontSize: 20, fontWeight: 600, margin: '0 0 8px' },
    subtitle: { fontSize: 14, lineHeight: 1.5, color: '#9298a5', margin: 0 },
    moduleList: {
        listStyle: 'none',
        margin: '0 0 24px',
        padding: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
    },
    moduleItem: {
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        fontSize: 14,
        color: '#c7cbd4',
    },
    moduleDot: {
        width: 6,
        height: 6,
        borderRadius: '50%',
        background: '#ff6b6b',
        flexShrink: 0,
    },
    dangerButton: {
        width: '100%',
        padding: '12px 16px',
        background: '#e53e3e',
        color: '#fff',
        border: 'none',
        borderRadius: 8,
        fontSize: 14,
        fontWeight: 600,
        cursor: 'pointer',
    },
    secondaryButton: {
        padding: '10px 16px',
        background: 'transparent',
        color: '#c7cbd4',
        border: '1px solid #2a2e37',
        borderRadius: 8,
        fontSize: 14,
        fontWeight: 500,
        cursor: 'pointer',
    },
    confirmBox: { display: 'flex', flexDirection: 'column', gap: 10 },
    confirmText: { fontSize: 14, color: '#c7cbd4', margin: 0 },
    input: {
        padding: '10px 12px',
        background: '#0f1115',
        border: '1px solid #2a2e37',
        borderRadius: 8,
        color: '#e6e8ec',
        fontSize: 14,
        outline: 'none',
    },
    confirmActions: { display: 'flex', gap: 10 },
    statusBox: {
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        fontSize: 14,
        color: '#c7cbd4',
    },
    spinner: {
        width: 14,
        height: 14,
        border: '2px solid #2a2e37',
        borderTopColor: '#e53e3e',
        borderRadius: '50%',
        display: 'inline-block',
        animation: 'spin 0.7s linear infinite',
    },
    errorBox: {
        background: 'rgba(255, 107, 107, 0.08)',
        border: '1px solid rgba(255, 107, 107, 0.3)',
        borderRadius: 8,
        padding: 14,
        fontSize: 14,
        color: '#ff9b9b',
    },
    successBox: {
        background: 'rgba(72, 187, 120, 0.08)',
        border: '1px solid rgba(72, 187, 120, 0.3)',
        borderRadius: 8,
        padding: 14,
        fontSize: 14,
        color: '#9ae6b4',
    },
    table: { width: '100%', margin: '10px 0 14px', borderCollapse: 'collapse' },
    tdLabel: {
        padding: '4px 0',
        fontSize: 13,
        color: '#c7cbd4',
    },
    tdValue: {
        padding: '4px 0',
        fontSize: 13,
        fontWeight: 600,
        textAlign: 'right',
        color: '#e6e8ec',
    },
}