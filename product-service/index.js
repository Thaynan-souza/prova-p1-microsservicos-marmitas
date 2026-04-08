const express = require('express');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

const app = express();
app.use(express.json());
const PORT = 3001;

let db; 

async function setupDatabase() {
    db = await open({
        filename: './database.sqlite',
        driver: sqlite3.Database
    });

    await db.exec(`
        CREATE TABLE IF NOT EXISTS products (
            id TEXT PRIMARY KEY,
            name TEXT,
            description TEXT,
            price REAL
        )
    `);

    const count = await db.get('SELECT COUNT(*) as total FROM products');
    if (count.total === 0) {
        await db.run(`
            INSERT INTO products (id, name, description, price) 
            VALUES ('prod_1', 'Marmita Frango com Batata Doce', '200g de frango grelhado e 100g de batata doce.', 18.50)
        `);
    }
    console.log("📦 Banco de dados SQLite pronto e conectado!");
}

app.post('/products', async (req, res) => {
    const { name, description, price } = req.body;
    const newId = `prod_${Date.now()}`;

    try {
        await db.run(
            'INSERT INTO products (id, name, description, price) VALUES (?, ?, ?, ?)',
            [newId, name, description, price]
        );
        res.status(201).json({ id: newId, name, description, price });
    } catch (error) {
        res.status(500).json({ error: "Erro ao salvar no banco de dados." });
    }
});

app.get('/products', async (req, res) => {
    const products = await db.all('SELECT * FROM products');
    res.status(200).json(products);
});

app.get('/products/:id', async (req, res) => {
    const product = await db.get('SELECT * FROM products WHERE id = ?', [req.params.id]);
    
    if (!product) {
        return res.status(404).json({ error: "Marmita não encontrada no catálogo." });
    }
    res.status(200).json(product);
});

setupDatabase().then(() => {
    app.listen(PORT, () => {
        console.log(`✅ Product Service rodando na porta ${PORT}`);
    });
});