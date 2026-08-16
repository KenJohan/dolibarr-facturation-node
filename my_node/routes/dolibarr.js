const express = require('express')
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const JSZip = require('jszip');
const mysql = require('mysql2/promise');

const router = express.Router()

// MariaDB pool for Dolibarr ERP
const dolibarrPool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'dolibarr',
    port: 3306,
    waitForConnections: true,
})

// Multer config for file uploads (memory storage)
const upload = multer({ storage: multer.memoryStorage() })

// Dossiers réutilisés par plusieurs routes
const IMAGES_DIR = path.resolve(__dirname, '..', 'NewApp', 'public', 'images')
const DOLIBARR_USERS_DOC_DIR = 'C:/xampp/htdocs/dolibarr/documents/users';

// ============================================================
//  HELPER — log propre
// ============================================================
const logLine = (label, count) =>
    console.log(`   ${label.padEnd(45)} → ${count} ligne(s)`)

// ============================================================
//  HELPER — safeQuery
//  Exécute une requête (DELETE, UPDATE...) en tolérant :
//   - ER_NO_SUCH_TABLE (1146)      → table optionnelle absente
//   - ER_BAD_FIELD_ERROR (1054)    → colonne optionnelle absente
//   - ER_ROW_IS_REFERENCED_2 (1451)→ contrainte FK résiduelle
//  Toute autre erreur SQL est toujours relancée (on ne masque
//  jamais une vraie erreur de syntaxe ou de connexion).
// ============================================================
const TOLERATED_ERRNOS = new Set([1146, 1054, 1451, 1091]) // 1091 = ER_CANT_DROP_FIELD_OR_KEY (index absent)

async function safeQuery(conn, sql, label) {
    try {
        const [result] = await conn.query(sql)
        if (label) logLine(label, result.affectedRows ?? 0)
        return result
    } catch (err) {
        if (TOLERATED_ERRNOS.has(err.errno)) {
            if (label) logLine(`${label} (ignorée : ${err.code})`, 0)
            return { affectedRows: 0 }
        }
        console.error(`❌  Erreur SQL sur "${label || sql}":`, err.message)
        throw err
    }
}

// Alias conservé pour compatibilité avec le code existant (extrafields)
const safeDelete = safeQuery

// ============================================================
//  HELPER — safeAlter
//  Pour les ALTER TABLE ... AUTO_INCREMENT : jamais bloquant.
//  Si la table n'existe pas ou toute autre erreur survient,
//  on logue et on continue (l'AUTO_INCREMENT n'est qu'un
//  confort, jamais critique pour l'intégrité des données).
// ============================================================
async function safeAlter(conn, sql, label) {
    try {
        await conn.query(sql)
    } catch (err) {
        console.warn(`⚠️  ${label || 'ALTER TABLE'} ignoré (${err.code || err.message})`)
    }
}

// ============================================================
//  HELPER — safeFsOp
//  Enveloppe les opérations fichiers pour qu'un souci d'accès
//  (fichier verrouillé, permission, chemin absent) ne fasse
//  jamais planter toute une route de reset.
// ============================================================
function safeFsOp(fn, label) {
    try {
        return fn()
    } catch (err) {
        console.warn(`⚠️  Opération fichier ignorée${label ? ' (' + label + ')' : ''}:`, err.message)
        return null
    }
}

function clearDirectoryFiles(dirPath) {
    let count = 0
    safeFsOp(() => {
        if (!fs.existsSync(dirPath)) return
        const files = fs.readdirSync(dirPath)
        files.forEach(f => {
            safeFsOp(() => fs.unlinkSync(path.join(dirPath, f)), `unlink ${f}`)
            count++
        })
    }, `readdir ${dirPath}`)
    return count
}

function clearUserDocsExceptAdmin(dirPath) {
    safeFsOp(() => {
        if (!fs.existsSync(dirPath)) return
        const dirs = fs.readdirSync(dirPath)
        dirs.forEach(d => {
            if (d !== '1' && d !== 'admin') {
                safeFsOp(
                    () => fs.rmSync(path.join(dirPath, d), { recursive: true, force: true }),
                    `rm ${d}`
                )
            }
        })
    }, `readdir ${dirPath}`)
}

// ============================================================
//  DOLIBARR — GET /api/dolibarr/bank-account
//  Returns the first bank account ID, creates one if needed
// ============================================================
router.get('/api/dolibarr/bank-account', async (req, res) => {
    let conn
    try {
        conn = await dolibarrPool.getConnection()
        const [rows] = await conn.query('SELECT rowid FROM llx_bank_account LIMIT 1')
        if (rows.length > 0) {
            return res.json({ success: true, accountId: rows[0].rowid })
        }
        // Create a default cash bank account
        const [result] = await conn.query(
            `INSERT INTO llx_bank_account (label, courant, clos, currency_code, entity, datec, ref)
             VALUES ('Caisse', 2, 0, 'MGA', 1, NOW(), 'CAISSE1')`
        )
        console.log('  Compte bancaire Dolibarr créé — ID:', result.insertId)
        res.json({ success: true, accountId: result.insertId })
    } catch (err) {
        console.error('❌  Erreur bank account:', err.message)
        res.status(500).json({ success: false, error: err.message })
    } finally {
        if (conn) conn.release()
    }
})

// ============================================================
//  DOLIBARR — DELETE /api/reset/dolibarr
//  Clears all imported data from Dolibarr MariaDB (Salaires)
// ============================================================
router.delete('/api/reset/dolibarr', async (req, res) => {
    let conn
    try {
        conn = await dolibarrPool.getConnection()
        await conn.query('SET FOREIGN_KEY_CHECKS = 0')

        // 1. Clean up bank entries linked to salary payments
        const bankUrls = await safeQuery(conn,
            `DELETE bu FROM llx_bank_url bu
             INNER JOIN llx_payment_salary ps ON bu.url_id = ps.rowid
             WHERE bu.type = 'payment_salary'`,
            'llx_bank_url (salary)'
        )

        const bankUrlsSal = await safeQuery(conn,
            `DELETE FROM llx_bank_url WHERE type = 'salary'`,
            'llx_bank_url (salary type)'
        )

        // 2. Delete bank transaction entries linked to salary payments
        const bankEntries = await safeQuery(conn,
            `DELETE b FROM llx_bank b
             INNER JOIN llx_payment_salary ps ON b.rowid = ps.fk_bank`,
            'llx_bank (salary payments)'
        )

        // 3. Delete salary payments
        const payments = await safeQuery(conn, 'DELETE FROM llx_payment_salary', 'llx_payment_salary')
        await safeAlter(conn, 'ALTER TABLE llx_payment_salary AUTO_INCREMENT = 1', 'llx_payment_salary AI')

        // 4. Delete salaries
        const salaries = await safeQuery(conn, 'DELETE FROM llx_salary', 'llx_salary')
        await safeAlter(conn, 'ALTER TABLE llx_salary AUTO_INCREMENT = 1', 'llx_salary AI')

        await safeQuery(conn, 'DELETE FROM llx_salary_extrafields', 'llx_salary_extrafields')

        // 5. Delete users (keep admin = rowid 1)
        const users = await safeQuery(conn, 'DELETE FROM llx_user WHERE rowid != 1', 'llx_user (sauf admin)')
        await safeAlter(conn, 'ALTER TABLE llx_user AUTO_INCREMENT = 2', 'llx_user AI')

        await safeQuery(
            conn,
            'DELETE FROM llx_user_extrafields WHERE fk_object NOT IN (SELECT rowid FROM llx_user)',
            'llx_user_extrafields'
        )

        await conn.query('SET FOREIGN_KEY_CHECKS = 1')

        // 6. Delete extracted images (frontend public/images)
        const imgCount = clearDirectoryFiles(IMAGES_DIR)

        // 7. Delete Dolibarr user documents (keep admin folder "1" or "admin")
        clearUserDocsExceptAdmin(DOLIBARR_USERS_DOC_DIR)

        const total = payments.affectedRows + salaries.affectedRows + users.affectedRows
        console.log(`\n  Reset Dolibarr — ${total} ligne(s) supprimée(s), ${imgCount} image(s) supprimée(s)\n`)
        res.json({
            success: true,
            message: `Reset effectué: ${users.affectedRows} utilisateur(s), ${salaries.affectedRows} salaire(s), ${payments.affectedRows} paiement(s), ${imgCount} image(s) supprimé(s)`,
        })
    } catch (err) {
        console.error('❌  Reset Dolibarr échoué:', err.message)
        try {
            if (conn) await conn.query('SET FOREIGN_KEY_CHECKS = 1')
        } catch {}
        res.status(500).json({ success: false, error: err.message })
    } finally {
        if (conn) conn.release()
    }
})

// ============================================================
//  DOLIBARR — DELETE /api/reset/comptabilite
//  Vide toute la comptabilité en partie double + plan comptable
// ============================================================
router.delete('/api/reset/comptabilite', async (req, res) => {
    let conn
    try {
        conn = await dolibarrPool.getConnection()
        await conn.query('SET FOREIGN_KEY_CHECKS = 0')

        await safeQuery(conn, 'DELETE FROM llx_accounting_bookkeeping_tmp', 'llx_accounting_bookkeeping_tmp')

        const ecritures = await safeQuery(conn, 'DELETE FROM llx_accounting_bookkeeping', 'llx_accounting_bookkeeping')
        await safeAlter(conn, 'ALTER TABLE llx_accounting_bookkeeping AUTO_INCREMENT = 1', 'llx_accounting_bookkeeping AI')

        // Plan comptable
        const accounts = await safeQuery(conn, 'DELETE FROM llx_accounting_account', 'llx_accounting_account')
        await safeAlter(conn, 'ALTER TABLE llx_accounting_account AUTO_INCREMENT = 1', 'llx_accounting_account AI')

        await safeQuery(conn, 'DELETE FROM llx_accounting_account_extrafields', 'llx_accounting_account_extrafields')

        // Journaux comptables
        const journals = await safeQuery(conn, 'DELETE FROM llx_accounting_journal', 'llx_accounting_journal')
        await safeAlter(conn, 'ALTER TABLE llx_accounting_journal AUTO_INCREMENT = 1', 'llx_accounting_journal AI')

        // Systèmes comptables / exercices fiscaux
        await safeQuery(conn, 'DELETE FROM llx_accounting_system', 'llx_accounting_system')

        await safeQuery(conn, 'DELETE FROM llx_accounting_fiscalyear', 'llx_accounting_fiscalyear')
        await safeAlter(conn, 'ALTER TABLE llx_accounting_fiscalyear AUTO_INCREMENT = 1', 'llx_accounting_fiscalyear AI')

        // Comptes par défaut (mapping catégories comptables) — table optionnelle
        await safeQuery(conn, 'DELETE FROM llx_accounting_account_category', 'llx_accounting_account_category')

        await conn.query('SET FOREIGN_KEY_CHECKS = 1')

        const total = ecritures.affectedRows + accounts.affectedRows + journals.affectedRows
        console.log(`\n  Reset Comptabilité — ${total} ligne(s) supprimée(s)\n`)
        res.json({
            success: true,
            message: `Reset effectué: ${ecritures.affectedRows} écriture(s), ${accounts.affectedRows} compte(s) comptable(s), ${journals.affectedRows} journal(aux)`,
        })
    } catch (err) {
        console.error('❌  Reset Comptabilité échoué:', err.message)
        try {
            if (conn) await conn.query('SET FOREIGN_KEY_CHECKS = 1')
        } catch {}
        res.status(500).json({ success: false, error: err.message })
    } finally {
        if (conn) conn.release()
    }
})

// ============================================================
//  DOLIBARR — DELETE /api/reset/banque
//  Vide toutes les transactions + comptes bancaires/caisse
// ============================================================
router.delete('/api/reset/banque', async (req, res) => {
    let conn
    try {
        conn = await dolibarrPool.getConnection()
        await conn.query('SET FOREIGN_KEY_CHECKS = 0')

        const bankUrl = await safeQuery(conn, 'DELETE FROM llx_bank_url', 'llx_bank_url')

        await safeQuery(conn, 'DELETE FROM llx_bank_class', 'llx_bank_class')
        await safeQuery(conn, 'DELETE FROM llx_bank_extrafields', 'llx_bank_extrafields')

        const bank = await safeQuery(conn, 'DELETE FROM llx_bank', 'llx_bank')
        await safeAlter(conn, 'ALTER TABLE llx_bank AUTO_INCREMENT = 1', 'llx_bank AI')

        // RIB / IBAN liés aux comptes
        const rib = await safeQuery(conn, 'DELETE FROM llx_societe_rib', 'llx_societe_rib')

        // Comptes bancaires et caisses eux-mêmes
        await safeQuery(conn, 'DELETE FROM llx_bank_account_extrafields', 'llx_bank_account_extrafields')

        const accounts = await safeQuery(conn, 'DELETE FROM llx_bank_account', 'llx_bank_account')
        await safeAlter(conn, 'ALTER TABLE llx_bank_account AUTO_INCREMENT = 1', 'llx_bank_account AI')

        await conn.query('SET FOREIGN_KEY_CHECKS = 1')

        const total = bank.affectedRows + accounts.affectedRows
        console.log(`\n  Reset Banque et caisse — ${total} ligne(s) supprimée(s)\n`)
        res.json({
            success: true,
            message: `Reset effectué: ${bank.affectedRows} transaction(s), ${accounts.affectedRows} compte(s) bancaire(s)/caisse`,
        })
    } catch (err) {
        console.error('❌  Reset Banque échoué:', err.message)
        try {
            if (conn) await conn.query('SET FOREIGN_KEY_CHECKS = 1')
        } catch {}
        res.status(500).json({ success: false, error: err.message })
    } finally {
        if (conn) conn.release()
    }
})

// ============================================================
//  DOLIBARR — DELETE /api/reset/taxes
//  Vide charges sociales/fiscales et leurs paiements
// ============================================================
router.delete('/api/reset/taxes', async (req, res) => {
    let conn
    try {
        conn = await dolibarrPool.getConnection()
        await conn.query('SET FOREIGN_KEY_CHECKS = 0')

        // Bank liés aux paiements de charges
        await safeQuery(conn,
            `DELETE bu FROM llx_bank_url bu
             INNER JOIN llx_paiementcharge pc ON bu.url_id = pc.rowid
             WHERE bu.type IN ('payment_sc', 'payment_vat')`,
            'llx_bank_url (charges)'
        )

        await safeQuery(conn,
            `DELETE b FROM llx_bank b
             INNER JOIN llx_paiementcharge pc ON b.rowid = pc.fk_bank`,
            'llx_bank (charges)'
        )

        const paiements = await safeQuery(conn, 'DELETE FROM llx_paiementcharge', 'llx_paiementcharge')
        await safeAlter(conn, 'ALTER TABLE llx_paiementcharge AUTO_INCREMENT = 1', 'llx_paiementcharge AI')

        await safeQuery(conn, 'DELETE FROM llx_paiementcharge_extrafields', 'llx_paiementcharge_extrafields')

        const charges = await safeQuery(conn, 'DELETE FROM llx_chargesociales', 'llx_chargesociales')
        await safeAlter(conn, 'ALTER TABLE llx_chargesociales AUTO_INCREMENT = 1', 'llx_chargesociales AI')

        await safeQuery(conn, 'DELETE FROM llx_chargesociales_extrafields', 'llx_chargesociales_extrafields')

        await conn.query('SET FOREIGN_KEY_CHECKS = 1')

        const total = paiements.affectedRows + charges.affectedRows
        console.log(`\n  Reset Taxes et dépenses spéciales — ${total} ligne(s) supprimée(s)\n`)
        res.json({
            success: true,
            message: `Reset effectué: ${charges.affectedRows} charge(s), ${paiements.affectedRows} paiement(s)`,
        })
    } catch (err) {
        console.error('❌  Reset Taxes échoué:', err.message)
        try {
            if (conn) await conn.query('SET FOREIGN_KEY_CHECKS = 1')
        } catch {}
        res.status(500).json({ success: false, error: err.message })
    } finally {
        if (conn) conn.release()
    }
})

// ============================================================
//  DOLIBARR — DELETE /api/reset/factures
//  Vide factures clients, fournisseurs, avoirs et paiements
// ============================================================
router.delete('/api/reset/factures', async (req, res) => {
    let conn
    try {
        conn = await dolibarrPool.getConnection()
        await conn.query('SET FOREIGN_KEY_CHECKS = 0')

        // --- Bank liés aux factures clients et fournisseurs ---
        await safeQuery(conn, `DELETE FROM llx_bank_url WHERE type = 'payment'`, 'llx_bank_url (factures clients)')
        await safeQuery(conn, `DELETE FROM llx_bank_url WHERE type = 'payment_supplier'`, 'llx_bank_url (factures fournisseurs)')

        await safeQuery(conn,
            `DELETE b FROM llx_bank b
             INNER JOIN llx_paiement p ON b.rowid = p.fk_bank`,
            'llx_bank (paiements clients)'
        )

        await safeQuery(conn,
            `DELETE b FROM llx_bank b
             INNER JOIN llx_paiementfourn pf ON b.rowid = pf.fk_bank`,
            'llx_bank (paiements fournisseurs)'
        )

        // --- Liens génériques objet-à-objet ---
        await safeQuery(conn, 'DELETE FROM llx_element_element', 'llx_element_element')

        // --- Factures clients ---
        await safeQuery(conn, 'DELETE FROM llx_paiement_facture', 'llx_paiement_facture')
        await safeQuery(conn, 'DELETE FROM llx_paiement_extrafields', 'llx_paiement_extrafields')

        const paiement = await safeQuery(conn, 'DELETE FROM llx_paiement', 'llx_paiement')
        await safeAlter(conn, 'ALTER TABLE llx_paiement AUTO_INCREMENT = 1', 'llx_paiement AI')

        await safeQuery(conn, 'DELETE FROM llx_facturedet_extrafields', 'llx_facturedet_extrafields')
        await safeQuery(conn, 'DELETE FROM llx_facturedet', 'llx_facturedet')
        await safeQuery(conn, 'DELETE FROM llx_facture_extrafields', 'llx_facture_extrafields')

        // Contient aussi les avoirs (type = 2, fk_facture_source)
        const facture = await safeQuery(conn, 'DELETE FROM llx_facture', 'llx_facture (factures + avoirs)')
        await safeAlter(conn, 'ALTER TABLE llx_facture AUTO_INCREMENT = 1', 'llx_facture AI')

        // --- Factures fournisseurs ---
        await safeQuery(conn, 'DELETE FROM llx_paiementfourn_facturefourn', 'llx_paiementfourn_facturefourn')

        const paiementFourn = await safeQuery(conn, 'DELETE FROM llx_paiementfourn', 'llx_paiementfourn')
        await safeAlter(conn, 'ALTER TABLE llx_paiementfourn AUTO_INCREMENT = 1', 'llx_paiementfourn AI')

        await safeQuery(conn, 'DELETE FROM llx_facture_fourn_det_extrafields', 'llx_facture_fourn_det_extrafields')
        await safeQuery(conn, 'DELETE FROM llx_facture_fourn_det', 'llx_facture_fourn_det')
        await safeQuery(conn, 'DELETE FROM llx_facture_fourn_extrafields', 'llx_facture_fourn_extrafields')

        const factureFourn = await safeQuery(conn, 'DELETE FROM llx_facture_fourn', 'llx_facture_fourn (factures + avoirs)')
        await safeAlter(conn, 'ALTER TABLE llx_facture_fourn AUTO_INCREMENT = 1', 'llx_facture_fourn AI')

        await conn.query('SET FOREIGN_KEY_CHECKS = 1')

        const total = facture.affectedRows + factureFourn.affectedRows +
                      paiement.affectedRows + paiementFourn.affectedRows

        console.log(`\n  Reset Factures et avoirs — ${total} ligne(s) supprimée(s)\n`)
        res.json({
            success: true,
            message: `Reset effectué: ${facture.affectedRows} facture(s)/avoir(s) client, ${factureFourn.affectedRows} facture(s)/avoir(s) fournisseur, ${paiement.affectedRows} paiement(s) client, ${paiementFourn.affectedRows} paiement(s) fournisseur`,
        })
    } catch (err) {
        console.error('❌  Reset Factures échoué:', err.message)
        try {
            if (conn) await conn.query('SET FOREIGN_KEY_CHECKS = 1')
        } catch {}
        res.status(500).json({ success: false, error: err.message })
    } finally {
        if (conn) conn.release()
    }
})

// ============================================================
//  DOLIBARR — DELETE /api/reset/produits
//  Vide les produits/services et toutes leurs données liées
//  (prix, fournisseurs, stock, catégories, traductions)
// ============================================================
router.delete('/api/reset/produits', async (req, res) => {
    let conn
    try {
        conn = await dolibarrPool.getConnection()
        await conn.query('SET FOREIGN_KEY_CHECKS = 0')

        // Mouvements de stock et stock par entrepôt
        const mouvements = await safeQuery(conn, 'DELETE FROM llx_stock_mouvement', 'llx_stock_mouvement')
        await safeAlter(conn, 'ALTER TABLE llx_stock_mouvement AUTO_INCREMENT = 1', 'llx_stock_mouvement AI')

        await safeQuery(conn, 'DELETE FROM llx_product_batch', 'llx_product_batch')
        const stock = await safeQuery(conn, 'DELETE FROM llx_product_stock', 'llx_product_stock')
        await safeAlter(conn, 'ALTER TABLE llx_product_stock AUTO_INCREMENT = 1', 'llx_product_stock AI')

        // Prix de vente (historique + grille quantité)
        await safeQuery(conn, 'DELETE FROM llx_product_price_by_qty', 'llx_product_price_by_qty')
        await safeQuery(conn, 'DELETE FROM llx_product_customer_price_log', 'llx_product_customer_price_log')
        await safeQuery(conn, 'DELETE FROM llx_product_customer_price', 'llx_product_customer_price')
        await safeQuery(conn, 'DELETE FROM llx_product_price', 'llx_product_price')

        // Prix fournisseurs
        await safeQuery(conn, 'DELETE FROM llx_product_fournisseur_price_log', 'llx_product_fournisseur_price_log')
        await safeQuery(conn, 'DELETE FROM llx_product_fournisseur_price', 'llx_product_fournisseur_price')

        // Nomenclatures / associations produit-produit (kits)
        await safeQuery(conn, 'DELETE FROM llx_product_association', 'llx_product_association')

        // Traductions et champs additionnels
        await safeQuery(conn, 'DELETE FROM llx_product_lang', 'llx_product_lang')
        await safeQuery(conn, 'DELETE FROM llx_product_extrafields', 'llx_product_extrafields')

        // Liens catégories <-> produits
        await safeQuery(conn, 'DELETE FROM llx_categorie_product', 'llx_categorie_product')

        // Table principale
        const products = await safeQuery(conn, 'DELETE FROM llx_product', 'llx_product')
        await safeAlter(conn, 'ALTER TABLE llx_product AUTO_INCREMENT = 1', 'llx_product AI')

        await conn.query('SET FOREIGN_KEY_CHECKS = 1')

        const total = products.affectedRows + stock.affectedRows + mouvements.affectedRows
        console.log(`\n  Reset Produits/Services — ${total} ligne(s) supprimée(s)\n`)
        res.json({
            success: true,
            message: `Reset effectué: ${products.affectedRows} produit(s)/service(s), ${stock.affectedRows} ligne(s) de stock, ${mouvements.affectedRows} mouvement(s) de stock`,
        })
    } catch (err) {
        console.error('❌  Reset Produits échoué:', err.message)
        try {
            if (conn) await conn.query('SET FOREIGN_KEY_CHECKS = 1')
        } catch {}
        res.status(500).json({ success: false, error: err.message })
    } finally {
        if (conn) conn.release()
    }
})

// ============================================================
//  DOLIBARR — DELETE /api/reset/all
//  Vide TOUT dans le bon ordre (une seule transaction) :
//  1. Factures et avoirs
//  1bis. Produits et services
//  2. Taxes et dépenses spéciales
//  3. Salaires
//  4. Banque et caisse
//  5. Comptabilité (plan comptable, journaux, écritures)
// ============================================================
router.delete('/api/reset/all', async (req, res) => {
    let conn
    const results = {}

    try {
        conn = await dolibarrPool.getConnection()
        await conn.beginTransaction()
        await conn.query('SET FOREIGN_KEY_CHECKS = 0')

        // ------------------------------------------------------
        // 1. FACTURES ET AVOIRS
        // ------------------------------------------------------
        await safeQuery(conn, `DELETE FROM llx_bank_url WHERE type = 'payment'`)
        await safeQuery(conn, `DELETE FROM llx_bank_url WHERE type = 'payment_supplier'`)
        await safeQuery(conn, `
            DELETE b FROM llx_bank b
            INNER JOIN llx_paiement p ON b.rowid = p.fk_bank
        `)
        await safeQuery(conn, `
            DELETE b FROM llx_bank b
            INNER JOIN llx_paiementfourn pf ON b.rowid = pf.fk_bank
        `)
        await safeQuery(conn, 'DELETE FROM llx_element_element')

        await safeQuery(conn, 'DELETE FROM llx_paiement_facture')
        await safeQuery(conn, 'DELETE FROM llx_paiement_extrafields')
        const paiement = await safeQuery(conn, 'DELETE FROM llx_paiement')
        await safeAlter(conn, 'ALTER TABLE llx_paiement AUTO_INCREMENT = 1')

        await safeQuery(conn, 'DELETE FROM llx_facturedet_extrafields')
        await safeQuery(conn, 'DELETE FROM llx_facturedet')
        await safeQuery(conn, 'DELETE FROM llx_facture_extrafields')
        const facture = await safeQuery(conn, 'DELETE FROM llx_facture')
        await safeAlter(conn, 'ALTER TABLE llx_facture AUTO_INCREMENT = 1')

        await safeQuery(conn, 'DELETE FROM llx_paiementfourn_facturefourn')
        const paiementFourn = await safeQuery(conn, 'DELETE FROM llx_paiementfourn')
        await safeAlter(conn, 'ALTER TABLE llx_paiementfourn AUTO_INCREMENT = 1')

        await safeQuery(conn, 'DELETE FROM llx_facture_fourn_det_extrafields')
        await safeQuery(conn, 'DELETE FROM llx_facture_fourn_det')
        await safeQuery(conn, 'DELETE FROM llx_facture_fourn_extrafields')
        const factureFourn = await safeQuery(conn, 'DELETE FROM llx_facture_fourn')
        await safeAlter(conn, 'ALTER TABLE llx_facture_fourn AUTO_INCREMENT = 1')

        results.factures = {
            factures_clients: facture.affectedRows,
            factures_fournisseurs: factureFourn.affectedRows,
            paiements_clients: paiement.affectedRows,
            paiements_fournisseurs: paiementFourn.affectedRows,
        }
        logLine('✓ Factures et avoirs', facture.affectedRows + factureFourn.affectedRows)

        // ------------------------------------------------------
        // 1bis. PRODUITS / SERVICES
        // ------------------------------------------------------
        const mouvements = await safeQuery(conn, 'DELETE FROM llx_stock_mouvement')
        await safeAlter(conn, 'ALTER TABLE llx_stock_mouvement AUTO_INCREMENT = 1')

        await safeQuery(conn, 'DELETE FROM llx_product_batch')
        const stock = await safeQuery(conn, 'DELETE FROM llx_product_stock')
        await safeAlter(conn, 'ALTER TABLE llx_product_stock AUTO_INCREMENT = 1')

        await safeQuery(conn, 'DELETE FROM llx_product_price_by_qty')
        await safeQuery(conn, 'DELETE FROM llx_product_customer_price_log')
        await safeQuery(conn, 'DELETE FROM llx_product_customer_price')
        await safeQuery(conn, 'DELETE FROM llx_product_price')

        await safeQuery(conn, 'DELETE FROM llx_product_fournisseur_price_log')
        await safeQuery(conn, 'DELETE FROM llx_product_fournisseur_price')

        await safeQuery(conn, 'DELETE FROM llx_product_association')
        await safeQuery(conn, 'DELETE FROM llx_product_lang')
        await safeQuery(conn, 'DELETE FROM llx_product_extrafields')
        await safeQuery(conn, 'DELETE FROM llx_categorie_product')

        const products = await safeQuery(conn, 'DELETE FROM llx_product')
        await safeAlter(conn, 'ALTER TABLE llx_product AUTO_INCREMENT = 1')

        results.produits = {
            produits_services: products.affectedRows,
            stock: stock.affectedRows,
            mouvements: mouvements.affectedRows,
        }
        logLine('✓ Produits et services', products.affectedRows)

        // ------------------------------------------------------
        // 2. TAXES ET DÉPENSES SPÉCIALES
        // ------------------------------------------------------   
        await safeQuery(conn, `
            DELETE bu FROM llx_bank_url bu
            INNER JOIN llx_paiementcharge pc ON bu.url_id = pc.rowid
            WHERE bu.type IN ('payment_sc', 'payment_vat')
        `)
        await safeQuery(conn, `
            DELETE b FROM llx_bank b
            INNER JOIN llx_paiementcharge pc ON b.rowid = pc.fk_bank
        `)
        const paiementCharge = await safeQuery(conn, 'DELETE FROM llx_paiementcharge')
        await safeAlter(conn, 'ALTER TABLE llx_paiementcharge AUTO_INCREMENT = 1')
        await safeQuery(conn, 'DELETE FROM llx_paiementcharge_extrafields')

        await safeQuery(conn, 'DELETE FROM llx_chargesociales_extrafields')
        const charges = await safeQuery(conn, 'DELETE FROM llx_chargesociales')
        await safeAlter(conn, 'ALTER TABLE llx_chargesociales AUTO_INCREMENT = 1')

        results.taxes = {
            charges: charges.affectedRows,
            paiements: paiementCharge.affectedRows,
        }
        logLine('✓ Taxes et dépenses spéciales', charges.affectedRows)

        // ------------------------------------------------------
        // 3. SALAIRES
        // ------------------------------------------------------
        await safeQuery(conn, `
            DELETE bu FROM llx_bank_url bu
            INNER JOIN llx_payment_salary ps ON bu.url_id = ps.rowid
            WHERE bu.type = 'payment_salary'
        `)
        await safeQuery(conn, `DELETE FROM llx_bank_url WHERE type = 'salary'`)
        await safeQuery(conn, `
            DELETE b FROM llx_bank b
            INNER JOIN llx_payment_salary ps ON b.rowid = ps.fk_bank
        `)

        const payments = await safeQuery(conn, 'DELETE FROM llx_payment_salary')
        await safeAlter(conn, 'ALTER TABLE llx_payment_salary AUTO_INCREMENT = 1')

        const salaries = await safeQuery(conn, 'DELETE FROM llx_salary')
        await safeAlter(conn, 'ALTER TABLE llx_salary AUTO_INCREMENT = 1')
        await safeQuery(conn, 'DELETE FROM llx_salary_extrafields')

        const users = await safeQuery(conn, 'DELETE FROM llx_user WHERE rowid != 1')
        await safeAlter(conn, 'ALTER TABLE llx_user AUTO_INCREMENT = 2')
        await safeQuery(conn, 'DELETE FROM llx_user_extrafields WHERE fk_object NOT IN (SELECT rowid FROM llx_user)')

        results.salaires = {
            salaires: salaries.affectedRows,
            paiements: payments.affectedRows,
            utilisateurs: users.affectedRows,
        }
        logLine('✓ Salaires', salaries.affectedRows + payments.affectedRows)

        // ------------------------------------------------------
        // 4. BANQUE ET CAISSE
        // ------------------------------------------------------
        await safeQuery(conn, 'DELETE FROM llx_bank_url')
        await safeQuery(conn, 'DELETE FROM llx_bank_class')
        await safeQuery(conn, 'DELETE FROM llx_bank_extrafields')
        const bank = await safeQuery(conn, 'DELETE FROM llx_bank')
        await safeAlter(conn, 'ALTER TABLE llx_bank AUTO_INCREMENT = 1')

        await safeQuery(conn, 'DELETE FROM llx_societe_rib')
        await safeQuery(conn, 'DELETE FROM llx_bank_account_extrafields')
        const accounts = await safeQuery(conn, 'DELETE FROM llx_bank_account')
        await safeAlter(conn, 'ALTER TABLE llx_bank_account AUTO_INCREMENT = 1')

        results.banque = {
            transactions: bank.affectedRows,
            comptes: accounts.affectedRows,
        }
        logLine('✓ Banque et caisse', bank.affectedRows + accounts.affectedRows)

        // ------------------------------------------------------
        // 5. COMPTABILITÉ DOUBLE
        // ------------------------------------------------------
        await safeQuery(conn, 'DELETE FROM llx_accounting_bookkeeping_tmp')
        const ecritures = await safeQuery(conn, 'DELETE FROM llx_accounting_bookkeeping')
        await safeAlter(conn, 'ALTER TABLE llx_accounting_bookkeeping AUTO_INCREMENT = 1')

        await safeQuery(conn, 'DELETE FROM llx_accounting_account_extrafields')
        const accountsCompta = await safeQuery(conn, 'DELETE FROM llx_accounting_account')
        await safeAlter(conn, 'ALTER TABLE llx_accounting_account AUTO_INCREMENT = 1')

        const journals = await safeQuery(conn, 'DELETE FROM llx_accounting_journal')
        await safeAlter(conn, 'ALTER TABLE llx_accounting_journal AUTO_INCREMENT = 1')

        await safeQuery(conn, 'DELETE FROM llx_accounting_system')
        await safeQuery(conn, 'DELETE FROM llx_accounting_fiscalyear')
        await safeAlter(conn, 'ALTER TABLE llx_accounting_fiscalyear AUTO_INCREMENT = 1')
        // Table optionnelle — n'existe que si des catégories comptables ont été configurées
        await safeQuery(conn, 'DELETE FROM llx_accounting_account_category')

        results.comptabilite = {
            ecritures: ecritures.affectedRows,
            comptes: accountsCompta.affectedRows,
            journaux: journals.affectedRows,
        }
        logLine('✓ Comptabilité double', ecritures.affectedRows + accountsCompta.affectedRows)

        await conn.query('SET FOREIGN_KEY_CHECKS = 1')
        await conn.commit()

        // ------------------------------------------------------
        // Fichiers : images + documents utilisateurs
        // ------------------------------------------------------
        const imgCount = clearDirectoryFiles(IMAGES_DIR)
        clearUserDocsExceptAdmin(DOLIBARR_USERS_DOC_DIR)

        console.log('\n  ✅  Reset complet Dolibarr terminé\n')
        res.json({
            success: true,
            message: 'Reset complet effectué sur les 6 modules',
            details: results,
            images_supprimees: imgCount,
        })
    } catch (err) {
        console.error('❌  Reset All échoué:', err.message)
        try {
            if (conn) {
                await conn.query('SET FOREIGN_KEY_CHECKS = 1')
                await conn.rollback()
            }
        } catch {}
        res.status(500).json({ success: false, error: err.message })
    } finally {
        if (conn) conn.release()
    }
})

// ============================================================
//  DOLIBARR — POST /api/upload-zip
//  Extracts images from uploaded ZIP to NewApp/public/images/
//  and links each one to the matching Dolibarr user photo (+ thumbs)
// ============================================================
router.post('/api/upload-zip', upload.single('zipfile'), async (req, res) => {
    let conn
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'Aucun fichier reçu' })
        }

        let mapping = {}
        try {
            mapping = req.body.mapping ? JSON.parse(req.body.mapping) : {}
        } catch (parseErr) {
            console.warn('⚠️  mapping JSON invalide, poursuite sans mapping:', parseErr.message)
        }

        let zip
        try {
            zip = await JSZip.loadAsync(req.file.buffer)
        } catch (zipErr) {
            return res.status(400).json({ success: false, message: 'Fichier ZIP invalide ou corrompu' })
        }

        safeFsOp(() => {
            if (!fs.existsSync(IMAGES_DIR)) fs.mkdirSync(IMAGES_DIR, { recursive: true })
        }, 'mkdir IMAGES_DIR')

        const extracted = []
        const errors = []
        let linkedCount = 0

        // Une seule connexion réutilisée pour tous les UPDATE de la requête
        conn = await dolibarrPool.getConnection()

        for (const [name, entry] of Object.entries(zip.files)) {
            if (entry.dir) continue
            const basename = path.basename(name)

            try {
                const data = await entry.async('nodebuffer')

                fs.writeFileSync(path.join(IMAGES_DIR, basename), data)
                extracted.push(basename)

                const refEmploye = path.parse(basename).name
                const userId = mapping[refEmploye]

                if (userId) {
                    const userPhotosDir = path.join(DOLIBARR_USERS_DOC_DIR, String(userId), 'photos')
                    safeFsOp(() => {
                        if (!fs.existsSync(userPhotosDir)) fs.mkdirSync(userPhotosDir, { recursive: true })
                        fs.writeFileSync(path.join(userPhotosDir, basename), data)

                        const thumbsDir = path.join(userPhotosDir, 'thumbs')
                        if (!fs.existsSync(thumbsDir)) fs.mkdirSync(thumbsDir, { recursive: true })
                        const ext = path.extname(basename)
                        const nameWithoutExt = path.parse(basename).name
                        fs.writeFileSync(path.join(thumbsDir, `${nameWithoutExt}_small${ext}`), data)
                        fs.writeFileSync(path.join(thumbsDir, `${nameWithoutExt}_mini${ext}`), data)
                    }, `photos ${basename}`)

                    // Update llx_user photo
                    try {
                        await conn.query('UPDATE llx_user SET photo = ? WHERE rowid = ?', [basename, userId])
                        linkedCount++
                    } catch (dbErr) {
                        console.error(`Erreur update photo pour user ${userId}:`, dbErr.message)
                        errors.push(`user ${userId}: ${dbErr.message}`)
                    }
                }
            } catch (fileErr) {
                console.error(`Erreur traitement fichier ${basename}:`, fileErr.message)
                errors.push(`${basename}: ${fileErr.message}`)
            }
        }

        console.log(`  ZIP extrait — ${extracted.length} fichier(s) dont ${linkedCount} lié(s) aux employés.`)
        res.json({
            success: true,
            files: extracted,
            errors: errors.length ? errors : undefined,
            message: `${extracted.length} image(s) extraite(s), ${linkedCount} photo(s) de profil associée(s).${errors.length ? ` (${errors.length} erreur(s) ignorée(s))` : ''}`
        })
    } catch (err) {
        console.error('❌  Upload ZIP échoué:', err.message)
        res.status(500).json({ success: false, error: err.message })
    } finally {
        if (conn) conn.release()
    }
})

// ============================================================
//  EXPORT
//  Ce fichier ne crée PAS son propre serveur : il exporte juste
//  le routeur, à monter dans votre app.js / index.js existant.
// ============================================================
module.exports = router