const express = require('express');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

const app = express();
app.use(express.json());
const PORT = 3003; // Porta do Order Service

let db;

async function setupDatabase() {
    db = await open({
        filename: './database.sqlite',
        driver: sqlite3.Database
    });

    await db.exec(`
        CREATE TABLE IF NOT EXISTS orders (
            id TEXT PRIMARY KEY,
            userId TEXT,
            items TEXT,
            totalAmount REAL,
            status TEXT
        )
    `);
    console.log("📦 Banco de dados SQLite de Pedidos pronto e conectado!");
}


app.post('/orders', async (req, res) => {
    const { userId, items } = req.body;
    let totalAmount = 0;

    try {
        for (let item of items) {
            const productRes = await fetch(`http://localhost:3001/products/${item.productId}`);
            if (!productRes.ok) return res.status(404).json({ error: "Produto não encontrado no catálogo." });
            const product = await productRes.json();

            const inventoryRes = await fetch(`http://localhost:3004/inventory/${item.productId}`);
            if (!inventoryRes.ok) return res.status(404).json({ error: "Produto não encontrado no estoque." });
            const inventory = await inventoryRes.json();

            if (inventory.availableQuantity < item.quantity) {
                return res.status(400).json({ error: `Estoque insuficiente para a marmita: ${product.name}` });
            }

            totalAmount += (product.price * item.quantity);
        }

        const orderId = `ord_${Date.now()}`;
        const itemsJsonString = JSON.stringify(items); 
        
        await db.run(
            'INSERT INTO orders (id, userId, items, totalAmount, status) VALUES (?, ?, ?, ?, ?)',
            [orderId, userId, itemsJsonString, totalAmount, 'CRIADO']
        );

        const paymentRes = await fetch('http://localhost:3005/payments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                orderId: orderId,
                amount: totalAmount,
                paymentMethod: "PIX"
            })
        });
        const payment = await paymentRes.json();

        let finalStatus = "CANCELADO";

        if (payment.status === "APROVADO") {
            finalStatus = "PAGO";

            await db.run('UPDATE orders SET status = ? WHERE id = ?', [finalStatus, orderId]);

            // Avisa o estoque para dar baixa
            for (let item of items) {
                await fetch(`http://localhost:3004/inventory/${item.productId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ quantityToDeduct: item.quantity })
                });
            }
        } else {
            await db.run('UPDATE orders SET status = ? WHERE id = ?', [finalStatus, orderId]);
        }

        res.status(201).json({
            id: orderId,
            userId,
            items,
            totalAmount,
            status: finalStatus
        });

    } catch (error) {
        console.error("Erro no fluxo do pedido:", error);
        res.status(500).json({ error: "Erro interno de comunicação entre os microsserviços." });
    }
});

app.get('/orders/:id', async (req, res) => {
    const order = await db.get('SELECT * FROM orders WHERE id = ?', [req.params.id]);
    
    if (!order) return res.status(404).json({ error: "Pedido não encontrado." });
    
    order.items = JSON.parse(order.items);
    
    res.status(200).json(order);
});

setupDatabase().then(() => {
    app.listen(PORT, () => {
        console.log(`✅ Order Service rodando na porta ${PORT}`);
    });
});