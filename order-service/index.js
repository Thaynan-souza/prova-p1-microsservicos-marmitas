const express = require('express');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

const app = express();
app.use(express.json());
const PORT = 3003; 

let db;

// Configuração do Banco de Dados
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
    console.log("📦 Banco de dados de Pedidos pronto!");
}

// Rota Principal: Criar Pedido
app.post('/orders', async (req, res) => {
    const { userId, items } = req.body;
    let totalAmount = 0;

    try {
        console.log(`\n--- Novo pedido recebido para o usuário: ${userId} ---`);

        // 1. VALIDAR USUÁRIO (Porta 3002)
        const userRes = await fetch(`http://localhost:3002/users/${userId}`);
        if (!userRes.ok) {
            console.log(`❌ Erro: Usuário ${userId} não encontrado no User Service.`);
            return res.status(404).json({ error: "Usuário não encontrado. Compra negada." });
        }
        const user = await userRes.json();
        console.log(`✅ Usuário validado: ${user.name}`);

        // 2. VALIDAR PRODUTOS E ESTOQUE (Portas 3001 e 3004)
        for (let item of items) {
            // Verifica se o produto existe no catálogo
            const productRes = await fetch(`http://localhost:3001/products/${item.productId}`);
            if (!productRes.ok) {
                console.log(`❌ Erve: Produto ${item.productId} não existe no catálogo.`);
                return res.status(404).json({ error: "Produto não encontrado no catálogo." });
            }
            const product = await productRes.json();

            // Verifica se tem no estoque
            const inventoryRes = await fetch(`http://localhost:3004/inventory/${item.productId}`);
            if (!inventoryRes.ok) {
                console.log(`❌ Erro: Produto ${item.productId} não encontrado no inventário.`);
                return res.status(404).json({ error: "Produto não encontrado no estoque." });
            }
            const inventory = await inventoryRes.json();

            // Verifica quantidade disponível
            if (inventory.quantity < item.quantity) {
                console.log(`❌ Erro: Estoque insuficiente para ${product.name}.`);
                return res.status(400).json({ error: `Estoque insuficiente para: ${product.name}` });
            }

            totalAmount += (product.price * item.quantity);
        }

        // 3. REGISTRAR PEDIDO INICIAL NO BANCO
        const orderId = `ord_${Date.now()}`;
        const itemsJsonString = JSON.stringify(items); 
        
        await db.run(
            'INSERT INTO orders (id, userId, items, totalAmount, status) VALUES (?, ?, ?, ?, ?)',
            [orderId, userId, itemsJsonString, totalAmount, 'CRIADO']
        );
        console.log(`📝 Pedido ${orderId} registrado com status CRIADO.`);

        // 4. PROCESSAR PAGAMENTO (Porta 3005)
        console.log(`💳 Solicitando pagamento de R$ ${totalAmount.toFixed(2)} via PIX...`);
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
            console.log(`💰 Pagamento aprovado para o pedido ${orderId}!`);

            // Atualiza status no banco de pedidos
            await db.run('UPDATE orders SET status = ? WHERE id = ?', [finalStatus, orderId]);

            // 5. BAIXA NO ESTOQUE (Porta 3004 - Método PUT)
            console.log(`📉 Atualizando estoque...`);
            for (let item of items) {
                await fetch(`http://localhost:3004/inventory/${item.productId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ quantityToDeduct: item.quantity })
                });
            }
        } else {
            console.log(`❌ Pagamento negado para o pedido ${orderId}.`);
            await db.run('UPDATE orders SET status = ? WHERE id = ?', [finalStatus, orderId]);
        }

        // 6. RESPOSTA FINAL
        res.status(201).json({
            id: orderId,
            userId,
            items,
            totalAmount,
            status: finalStatus
        });

    } catch (error) {
        console.error("💥 Erro crítico no fluxo do pedido:", error);
        res.status(500).json({ error: "Erro interno de comunicação entre os microsserviços." });
    }
});

// Rota para consultar um pedido específico
app.get('/orders/:id', async (req, res) => {
    const order = await db.get('SELECT * FROM orders WHERE id = ?', [req.params.id]);
    if (!order) return res.status(404).json({ error: "Pedido não encontrado." });
    order.items = JSON.parse(order.items);
    res.status(200).json(order);
});

// Inicialização
setupDatabase().then(() => {
    app.listen(PORT, () => {
        console.log(`✅ Order Service ativo na porta ${PORT}`);
    });
});