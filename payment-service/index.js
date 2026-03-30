const express = require('express');
const app = express();
app.use(express.json());

const PORT = 3005;

// 1. Rota para processar (simular) um pagamento (POST /payments)
app.post('/payments', (req, res) => {
    const { orderId, amount, paymentMethod } = req.body;

    // Simulação de processamento...
    
    // Validando se os dados básicos foram enviados
    if (!orderId || !amount) {
        return res.status(400).json({ error: "Dados de pagamento incompletos." });
    }

    // Retornando sucesso simulado
    res.status(200).json({
        paymentId: `pay_${Math.floor(Math.random() * 10000)}`, // Gera um ID aleatório
        orderId: orderId,
        status: "APROVADO",
        processedAt: new Date().toISOString()
    });
});

// Inicia o servidor
app.listen(PORT, () => {
    console.log(`✅ Payment Service rodando na porta ${PORT}`);
});