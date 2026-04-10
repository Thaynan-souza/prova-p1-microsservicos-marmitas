const express = require('express');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

const app = express();
app.use(express.json());
const PORT = 3005;

let db;

async function setupDatabase() {
    db = await open({
        filename: './database.sqlite',
        driver: sqlite3.Database
    });

    await db.exec(`
        CREATE TABLE IF NOT EXISTS payments (
            transactionId TEXT PRIMARY KEY,
            orderId TEXT,
            amount REAL,
            paymentMethod TEXT,
            status TEXT,
            createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);
    console.log("📦 Banco de dados de Pagamentos pronto!");
}


app.post('/payments', async (req, res) => {
    const { orderId, amount, paymentMethod } = req.body;
    
    const status = amount > 500 ? "REJEITADO" : "APROVADO";
    const transactionId = `tr_` + Math.random().toString(36).substr(2, 9);

    try {
        await db.run(
            'INSERT INTO payments (transactionId, orderId, amount, paymentMethod, status) VALUES (?, ?, ?, ?, ?)',
            [transactionId, orderId, amount, paymentMethod, status]
        );

        res.status(200).json({
            transactionId,
            status,
            message: status === "APROVADO" ? "Pagamento confirmado com sucesso." : "Pagamento negado pela operadora."
        });
    } catch (error) {
        res.status(500).json({ error: "Erro ao registrar pagamento no banco." });
    }
});

app.get('/payments', async (req, res) => {
    const history = await db.all('SELECT * FROM payments ORDER BY createdAt DESC');
    res.json(history);
});

setupDatabase().then(() => {
    app.listen(PORT, () => {
        console.log(`✅ Payment Service com BD rodando na porta ${PORT}`);
    });
});