const express = require('express');
const app = express();
app.use(express.json());

const PORT = 3004;

// Banco de Dados em memória para o Estoque
let inventory = [
    {
        productId: "prod_1",
        availableQuantity: 25
    }
];

// 1. Rota para consultar o estoque de um produto (GET /inventory/:productId)
app.get('/inventory/:productId', (req, res) => {
    const item = inventory.find(i => i.productId === req.params.productId);
    
    if (!item) {
        return res.status(404).json({ error: "Produto não encontrado no estoque." });
    }
    
    res.status(200).json(item);
});

// 2. Rota para dar baixa no estoque (PUT /inventory/:productId)
app.put('/inventory/:productId', (req, res) => {
    const { quantityToDeduct } = req.body;
    const itemIndex = inventory.findIndex(i => i.productId === req.params.productId);
    
    if (itemIndex === -1) {
        return res.status(404).json({ error: "Produto não encontrado no estoque." });
    }

    // Regra de negócio: Não permitir pedidos com quantidade superior ao estoque disponível [cite: 61]
    if (inventory[itemIndex].availableQuantity < quantityToDeduct) {
        return res.status(400).json({ error: "Estoque insuficiente para esta quantidade." });
    }
    
    // Deduz a quantidade
    inventory[itemIndex].availableQuantity -= quantityToDeduct;
    
    res.status(200).json({
        productId: inventory[itemIndex].productId,
        availableQuantity: inventory[itemIndex].availableQuantity,
        message: "Estoque atualizado com sucesso."
    });
});

// Inicia o servidor
app.listen(PORT, () => {
    console.log(`✅ Inventory Service rodando na porta ${PORT}`);
});