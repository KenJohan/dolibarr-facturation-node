const express = require("express");
const router = express.Router();

const db = require("../database/database");


// ===============================
// Liste des remises
// ===============================
router.get("/", (req, res) => {

    db.all(
        `
        SELECT *
        FROM avec_remise
        ORDER BY created_at DESC
        `,
        [],
        (err, rows) => {

            if (err) {
                return res.status(500).json({
                    error: err.message
                });
            }

            res.json(rows);

        }
    );

});


// ===============================
// Total des remises par mois
// ===============================
router.get("/monthly", (req, res) => {

    db.all(
        `
        SELECT
            substr(created_at,1,7) AS month,
            SUM(remise_montant) AS total_remise
        FROM avec_remise
        GROUP BY substr(created_at,1,7)
        ORDER BY month
        `,
        [],
        (err, rows) => {

            if(err){

                return res.status(500).json({
                    error: err.message
                });

            }

            res.json(rows);

        }
    );

});


// ===============================
// Remboursements
// ===============================
router.post("/remboursement", (req, res) => {
    const {
        invoice_id,
        montant
    } = req.body;

    db.run(
        `
        INSERT INTO remboursement
        (invoice_id, montant)
        VALUES (?,?)
        `,
        [invoice_id, montant || null],
        function(err){
            if(err){
                console.error("ERREUR SQLITE :", err.message);
                return res.status(500).json({ error: err.message });
            }
            res.json({
                id: this.lastID,
                invoice_id,
                montant,
                message: "Remboursement enregistrée"
            });
        }
    );
});


router.get("/remboursement", (req, res) => {

    db.all(
        `
        SELECT *
        FROM remboursement
        `,
        [],
        (err, rows) => {

            if (err) {
                return res.status(500).json({
                    error: err.message
                });
            }

            res.json(rows);

        }
    );

});


// ===============================
// Création d'une remise
// ===============================
router.post("/", (req, res) => {
    const {
        invoice_id,
        num_facture,
        montant,
        remise_montant,
        payment_ref
    } = req.body;

    db.run(
        `
        INSERT INTO avec_remise
        (invoice_id, num_facture, montant, remise_montant, payment_ref)
        VALUES (?,?,?,?,?)
        `,
        [invoice_id, num_facture, montant, remise_montant, payment_ref || null],
        function(err){
            if(err){
                console.error("ERREUR SQLITE :", err.message);
                return res.status(500).json({ error: err.message });
            }
            res.json({
                id: this.lastID,
                invoice_id,
                num_facture,
                montant,
                remise_montant,
                payment_ref,
                message: "Remise enregistrée"
            });
        }
    );
});


// ===============================
// Route générique — DOIT RESTER APRES /monthly ET /remboursement
// ===============================
router.get("/:id", (req, res) => {

    db.all(
        `
        SELECT *
        FROM avec_remise
        where invoice_id = ?
        `,
        [req.params.id],
        (err, rows) => {

            if (err) {
                return res.status(500).json({
                    error: err.message
                });
            }
            res.json(rows);

        }
    );

});


router.delete("/:id", (req, res) => {
  db.run(
    "DELETE FROM avec_remise WHERE id=?",
    [req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });

      res.json({
        message: "Date paiement supprimee",
      });
    }
  );
});


router.delete("/remboursement/:id", (req, res) => {
  db.run(
    "DELETE FROM remboursement WHERE id=?",
    [req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });

      res.json({
        message: "Date paiement supprimee",
      });
    }
  );
});


router.delete("/invoice/:id", (req, res) => {
  db.run(
    "DELETE FROM avec_remise WHERE invoice_id =?",
    [req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });

      res.json({
        message: "Paiements avec invoice supprimee",
      });
    }
  );
});



router.delete("/by-ref/:ref", (req, res) => {
  db.run(
    "DELETE FROM avec_remise WHERE payment_ref = ?",
    [req.params.ref],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({
        deletedCount: this.changes,
        message: "Remises liées au paiement supprimées"
      });
    }
  );
});


router.delete("/by-num/:num", (req, res) => {
  db.run(
    "DELETE FROM avec_remise WHERE num_facture = ?",
    [req.params.ref],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({
        deletedCount: this.changes,
        message: "Remises liées au factures supprimées"
      });
    }
  );
});


router.post("/reset", (req, res) => {

    db.run(
        "DELETE FROM avec_remise",
        [],
        function (err) {

            if (err) {
                return res.status(500).json({
                    error: err.message
                });
            }

            // Remet l'AUTOINCREMENT à zéro
            db.run(
                "DELETE FROM sqlite_sequence WHERE name='avec_remise'",
                (err2) => {

                    if (err2) {
                        return res.status(500).json({
                            error: err2.message
                        });
                    }

                    res.json({
                        success: true,
                        deleted: this.changes,
                        message: "Toutes les remises ont été supprimées."
                    });

                }
            );

        }
    );

});


module.exports = router;