const express = require('express');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

const app = express();
app.use(express.json());
const PORT = 3002; // Porta do User Service

let db;

async function setupDatabase() {
    db = await open({
        filename: './database.sqlite',
        driver: sqlite3.Database
    });

    await db.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id TEXT PRIMARY KEY,
            name TEXT,
            email TEXT,
            phone TEXT
        )
    `);

    const count = await db.get('SELECT COUNT(*) as total FROM users');
    if (count.total === 0) {
        await db.run(`
            INSERT INTO users (id, name, email, phone) 
            VALUES ('usr_1', 'Thaynan', 'thaynan@email.com', '19999999999')
        `);
    }
    console.log("📦 Banco de dados SQLite de Usuários pronto e conectado!");
}

app.post('/users', async (req, res) => {
    const { name, email, phone } = req.body;
    const newId = `usr_${Date.now()}`;

    try {
        await db.run(
            'INSERT INTO users (id, name, email, phone) VALUES (?, ?, ?, ?)',
            [newId, name, email, phone]
        );
        res.status(201).json({ id: newId, name, email, phone });
    } catch (error) {
        res.status(500).json({ error: "Erro ao salvar usuário no banco de dados." });
    }
});

app.get('/users/:id', async (req, res) => {
    const user = await db.get('SELECT * FROM users WHERE id = ?', [req.params.id]);
    
    if (!user) {
        return res.status(404).json({ error: "Usuário não encontrado." });
    }
    res.status(200).json(user);
});

setupDatabase().then(() => {
    app.listen(PORT, () => {
        console.log(`✅ User Service rodando na porta ${PORT}`);
    });
});

// LISTAR TODOS OS USUÁRIOS (Sem ID na URL)
app.get('/users', async (req, res) => {
    try {
        const users = await db.all('SELECT * FROM users');
        
        // Se a lista estiver vazia, retorna um array vazio [], o que é normal
        res.status(200).json(users);
        
        console.log("📋 Lista de todos os usuários enviada com sucesso!");
    } catch (error) {
        console.error("❌ Erro ao buscar usuários:", error);
        res.status(500).json({ error: "Erro interno ao listar usuários." });
    }
});