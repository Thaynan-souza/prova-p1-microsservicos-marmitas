const express = require('express');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

const app = express();
app.use(express.json());
const PORT = 3004; // Porta do Inventory Service

let db;

async function setupDatabase() {
    db = await open({
        filename: './database.sqlite',
        driver: sqlite3.Database
    });

    await db.exec(`
        CREATE TABLE IF NOT EXISTS inventory (
            productId TEXT PRIMARY KEY,
            availableQuantity INTEGER
        )
    `);

    const count = await db.get('SELECT COUNT(*) as total FROM inventory');
    if (count.total === 0) {
        await db.run(`
            INSERT INTO inventory (productId, availableQuantity) 
            VALUES ('prod_1', 25)
        `);
    }
    console.log("📦 Banco de dados SQLite de Estoque pronto e conectado!");
}

app.get('/inventory/:productId', async (req, res) => {
    const item = await db.get('SELECT * FROM inventory WHERE productId = ?', [req.params.productId]);
    
    if (!item) {
        return res.status(404).json({ error: "Produto não encontrado no estoque." });
    }
    
    res.status(200).json(item);
});

app.put('/inventory/:productId', async (req, res) => {
    const { quantityToDeduct } = req.body;
    const productId = req.params.productId;

    try {
        const item = await db.get('SELECT * FROM inventory WHERE productId = ?', [productId]);
        
        if (!item) {
            return res.status(404).json({ error: "Produto não encontrado no estoque." });
        }

        if (item.availableQuantity < quantityToDeduct) {
            return res.status(400).json({ error: "Estoque insuficiente para esta quantidade." });
        }

        const newQuantity = item.availableQuantity - quantityToDeduct;
        
        await db.run(
            'UPDATE inventory SET availableQuantity = ? WHERE productId = ?',
            [newQuantity, productId]
        );
        
        res.status(200).json({
            productId: productId,
            availableQuantity: newQuantity,
            message: "Estoque atualizado com sucesso."
        });
    } catch (error) {
        res.status(500).json({ error: "Erro ao atualizar o banco de dados de estoque." });
    }
});

setupDatabase().then(() => {
    app.listen(PORT, () => {
        console.log(`✅ Inventory Service rodando na porta ${PORT}`);
    });
});