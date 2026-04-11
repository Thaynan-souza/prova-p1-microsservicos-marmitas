const express = require('express');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

const app = express();
app.use(express.json());
const PORT = 3004; 

let db;

// Configuração Inicial do Banco de Dados
async function setupDatabase() {
    db = await open({
        filename: './database.sqlite',
        driver: sqlite3.Database
    });

    await db.exec(`
        CREATE TABLE IF NOT EXISTS inventory (
            productId TEXT PRIMARY KEY,
            quantity INTEGER
        )
    `);

    // Inserção automática de um produto para teste inicial
    const count = await db.get('SELECT COUNT(*) as total FROM inventory');
    if (count.total === 0) {
        await db.run("INSERT INTO inventory (productId, quantity) VALUES ('prod_1', 50)");
    }
    console.log("📦 Banco de dados de Estoque (Inventory) pronto!");
}

// 1. LISTAR TODO O ESTOQUE (Para você ver tudo na tela)
app.get('/inventory', async (req, res) => {
    try {
        const allItems = await db.all('SELECT * FROM inventory');
        res.status(200).json(allItems);
    } catch (error) {
        res.status(500).json({ error: "Erro ao listar o estoque completo." });
    }
});

// 2. BUSCAR PRODUTO ESPECÍFICO
app.get('/inventory/:productId', async (req, res) => {
    try {
        const item = await db.get('SELECT * FROM inventory WHERE productId = ?', [req.params.productId]);
        if (!item) return res.status(404).json({ error: "Produto não encontrado." });
        res.status(200).json(item);
    } catch (error) {
        res.status(500).json({ error: "Erro ao buscar produto." });
    }
});

// 3. CADASTRAR NOVO PRODUTO (POST sem ID na URL)
app.post('/inventory', async (req, res) => {
    const { id, quantity } = req.body;

    if (!id || quantity === undefined) {
        return res.status(400).json({ error: "Envie 'id' e 'quantity' no corpo da requisição." });
    }

    try {
        await db.run('INSERT INTO inventory (productId, quantity) VALUES (?, ?)', [id, quantity]);
        console.log(`✨ Novo produto cadastrado: ${id}`);
        res.status(201).json({ id, quantity });
    } catch (e) {
        res.status(400).json({ error: "Erro: Este produto já existe no estoque." });
    }
});

// 4. ATUALIZAR ESTOQUE (PUT com ID na URL)
app.put('/inventory/:productId', async (req, res) => {
    const { quantityToDeduct, newTotalQuantity } = req.body;
    const productId = req.params.productId;

    try {
        const item = await db.get('SELECT * FROM inventory WHERE productId = ?', [productId]);
        if (!item) return res.status(404).json({ error: "Produto não encontrado para atualizar." });

        let finalQuantity;

        // Se enviar 'newTotalQuantity', ele define um valor fixo (Ajuste Manual)
        if (newTotalQuantity !== undefined) {
            finalQuantity = newTotalQuantity;
        } 
        // Se o Order Service enviar 'quantityToDeduct', ele subtrai (Venda)
        else if (quantityToDeduct !== undefined) {
            if (item.quantity < quantityToDeduct) {
                return res.status(400).json({ error: "Estoque insuficiente para a venda." });
            }
            finalQuantity = item.quantity - quantityToDeduct;
        } else {
            return res.status(400).json({ error: "Informe 'newTotalQuantity' ou 'quantityToDeduct'." });
        }

        await db.run('UPDATE inventory SET quantity = ? WHERE productId = ?', [finalQuantity, productId]);
        
        console.log(`🔄 Estoque do produto ${productId} atualizado para: ${finalQuantity}`);
        res.status(200).json({ productId, quantity: finalQuantity });
    } catch (error) {
        res.status(500).json({ error: "Erro interno ao atualizar estoque." });
    }
});

// Inicialização do Servidor
setupDatabase().then(() => {
    app.listen(PORT, () => {
        console.log(`✅ Inventory Service rodando na porta ${PORT}`);
    });
});