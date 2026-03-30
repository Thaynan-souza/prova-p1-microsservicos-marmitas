const express = require('express');
const app = express();
app.use(express.json());

const PORT = 3003;

// Banco de Dados em memória para Pedidos
let orders = [];

// 1. Rota para criar um novo pedido (POST /orders)
app.post('/orders', async (req, res) => {
    const { userId, items } = req.body;
    let totalAmount = 0;

    try {
        // --- PASSO A: Verificar Produto e Estoque ---
        for (let item of items) {
            // Consulta o Serviço de Catálogo (Porta 3001)
            const productRes = await fetch(`http://localhost:3001/products/${item.productId}`);
            if (!productRes.ok) return res.status(404).json({ error: "Produto não encontrado no catálogo." });
            const product = await productRes.json();

            // Consulta o Serviço de Estoque (Porta 3004)
            const inventoryRes = await fetch(`http://localhost:3004/inventory/${item.productId}`);
            if (!inventoryRes.ok) return res.status(404).json({ error: "Produto não encontrado no estoque." });
            const inventory = await inventoryRes.json();

            // Regra: Verifica se tem marmita suficiente
            if (inventory.availableQuantity < item.quantity) {
                return res.status(400).json({ error: `Estoque insuficiente para a marmita: ${product.name}` });
            }

            // Soma o valor total do pedido
            totalAmount += (product.price * item.quantity);
        }

        // --- PASSO B: Registrar o pedido com status CRIADO ---
        const newOrder = {
            id: `ord_${orders.length + 1}`,
            userId: userId,
            items: items,
            totalAmount: totalAmount,
            status: "CRIADO"
        };
        orders.push(newOrder);

        // --- PASSO C: Solicitar Pagamento (Porta 3005) ---
        const paymentRes = await fetch('http://localhost:3005/payments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                orderId: newOrder.id,
                amount: totalAmount,
                paymentMethod: "PIX"
            })
        });
        const payment = await paymentRes.json();

        // --- PASSO D: Atualizar Status e dar baixa no Estoque ---
        if (payment.status === "APROVADO") {
            newOrder.status = "PAGO";

            // Se pagou, avisa o estoque para dar baixa
            for (let item of items) {
                await fetch(`http://localhost:3004/inventory/${item.productId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ quantityToDeduct: item.quantity })
                });
            }
        } else {
            newOrder.status = "CANCELADO";
        }

        // Retorna o pedido finalizado para o cliente
        res.status(201).json(newOrder);

    } catch (error) {
        console.error("Erro no fluxo do pedido:", error);
        res.status(500).json({ error: "Erro interno de comunicação entre os microsserviços." });
    }
});

// 2. Rota para consultar um pedido (GET /orders/:id)
app.get('/orders/:id', (req, res) => {
    const order = orders.find(o => o.id === req.params.id);
    if (!order) return res.status(404).json({ error: "Pedido não encontrado." });
    
    res.status(200).json(order);
});

// Inicia o servidor
app.listen(PORT, () => {
    console.log(`✅ Order Service rodando na porta ${PORT}`);
});