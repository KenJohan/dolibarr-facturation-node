const express = require('express')
const cors = require('cors')
const dolibarrRoutes = require('./routes/dolibarr')
const discountRoutes = require("./routes/discountRules");
const avecRemiseRoutes = require("./routes/avecRemise");


const app = express()

app.use(cors({
    origin: 'http://localhost:5173', // origine de ton frontend Vite
}))
app.use(express.json())
app.use(dolibarrRoutes)   // monte toutes les routes /api/...
app.use(avecRemiseRoutes)


app.use("/api/discount-rules", discountRoutes);
app.use("/api/avec-remise", avecRemiseRoutes);


const PORT = process.env.PORT || 3001


app.listen(PORT, () => {
    console.log(`✅  Serveur démarré sur http://localhost:${PORT}`)
})