const path = require("path");
const sqlite3 = require("sqlite3").verbose();

const dbPath = path.join(__dirname, "database.sqlite");

const db = new sqlite3.Database(dbPath, (err)=>{
    if(err){
        console.error(err.message);
    }else{
        console.log("✅ SQLite connecté");
    }
});


db.serialize(()=>{

    db.run(`
        CREATE TABLE IF NOT EXISTS discount_rules(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            label TEXT NOT NULL,
            min_days INTEGER NOT NULL,
            max_days INTEGER,
            discount_percent REAL NOT NULL
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS avec_remise(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            invoice_id INTEGER,
            num_facture TEXT NOT NULL,
            montant REAL,
            remise_montant REAL,
            payment_ref TEXT,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
        )
    `);


    db.run(`
        CREATE TABLE IF NOT EXISTS remboursement(
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            invoice_id INTEGER,
            montant  INTEGER
        )
    `);
 


    // Initialisation uniquement si vide
    db.get(
        "SELECT COUNT(*) as count FROM discount_rules",
        [],
        (err,row)=>{

            if(row.count === 0){

                const stmt = db.prepare(`
                    INSERT INTO discount_rules
                    (
                        label,
                        min_days,
                        max_days,
                        discount_percent
                    )
                    VALUES(?,?,?,?)
                `);


                stmt.run(
                    "Paiement immédiat",
                    0,
                    0,
                    30
                );


                stmt.run(
                    "Moins d'une semaine",
                    1,
                    7,
                    15
                );


                stmt.run(
                    "Moins d'un mois",
                    8,
                    30,
                    10
                );


                stmt.run(
                    "Plus d'un mois",
                    31,
                    null,
                    0
                );


                stmt.finalize();

                console.log("✅ Configuration remise créée");
            }

        }
    );

});


module.exports = db;