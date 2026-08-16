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
        FROM avec_remise_date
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
// Création d'une remise
// ===============================
router.post("/", (req, res) => {

    console.log("DATA RECUE :", req.body);

    const {

        date_de_paiement,
        id_avec_remise

    } = req.body;

    db.run(
        `
        INSERT INTO avec_remise_date
        (
            date_de_paiement,
            id_avec_remise
        )
        VALUES
        (
            ?,?
        )
        `,
        [
            date_de_paiement,
            id_avec_remise
        ],
        function(err){

            if(err){

                console.error(
                    "ERREUR SQLITE :",
                    err.message
                );

                return res.status(500).json({
                    error: err.message
                });

            }

            res.json({

                id: this.lastID,

                 date_de_paiement,
                id_avec_remise,
                message: "Remise avec sa date_de_paiement  enregistrée"
            });

        }

    );

});


router.delete("/:id", (req, res) => {
  db.run(
    "DELETE FROM avec_remise_date WHERE id=?",
    [req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });

      res.json({
        message: "Date paiement supprimee",
      });
    }
  );
});


module.exports = router;