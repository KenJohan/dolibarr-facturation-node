const express = require("express");
const router = express.Router();

const db = require("../database/database");

router.get("/", (req, res) => {
  db.all(
    "SELECT * FROM discount_rules ORDER BY min_days",
    [],
    (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });

      res.json(rows);
    }
  );
});


router.get("/:id", (req, res) => {
  db.get(
    "SELECT * FROM discount_rules WHERE id=?",
    [req.params.id],
    (err, row) => {
      if (err) return res.status(500).json({ error: err.message });

      if (!row)
        return res.status(404).json({ message: "Règle introuvable" });

      res.json(row);
    }
  );
});

router.post("/", (req, res) => {

    console.log("DATA RECUE :", req.body);

    const {
        label,
        min_days,
        max_days,
        discount_percent
    } = req.body;


    db.run(
        `
        INSERT INTO discount_rules
        (
            label,
            min_days,
            max_days,
            discount_percent
        )
        VALUES(?,?,?,?)
        `,
        [
            label,
            min_days,
            max_days,
            discount_percent
        ],
        function(err){

            if(err){

                console.error(
                    "ERREUR SQLITE :",
                    err.message
                );

                return res.status(500).json({
                    error:err.message
                });

            }


            res.json({
                id:this.lastID,
                message:"Règle créée"
            });

        }
    );

});

router.put("/:id", (req, res) => {
  const { min_days, max_days, discount_percent } = req.body;

  db.run(
    `UPDATE discount_rules
        SET min_days=?,
            max_days=?,
            discount_percent=?
      WHERE id=?`,
    [
      min_days,
      max_days,
      discount_percent,
      req.params.id,
    ],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });

      res.json({
        message: "Règle modifiée",
      });
    }
  );
});

router.delete("/:id", (req, res) => {
  db.run(
    "DELETE FROM discount_rules WHERE id=?",
    [req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });

      res.json({
        message: "Règle supprimée",
      });
    }
  );
});

module.exports = router;