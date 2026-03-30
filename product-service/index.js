const express = require('express');
const app = express();
app.use(express.json()); // Permite que a nossa API entenda requisições no formato JSON

const PORT = 3001;

// Nosso "Banco de Dados" em memória para os produtos (Marmitas)
let products = [
    {
        id: "prod_1",
        name: "Marmita Frango com Batata Doce",
        description: "200g de frango grelhado e 100g de batata doce.",
        price: 18.50
    }
];

// 1. Rota para cadastrar um novo produto (POST /products)
app.post('/products', (req, res) => {
    const { name, description, price } = req.body;
    
    const newProduct = {
        id: `prod_${products.length + 1}`, // Gera um ID sequencial simples
        name,
        description,
        price
    };
    
    products.push(newProduct);
    res.status(201).json(newProduct);
});

// 2. Rota para listar todos os produtos (GET /products)
app.get('/products', (req, res) => {
    res.status(200).json(products);
});

// 3. Rota para buscar um produto específico pelo ID (GET /products/:id)
app.get('/products/:id', (req, res) => {
    const product = products.find(p => p.id === req.params.id);
    
    if (!product) {
        return res.status(404).json({ error: "Marmita não encontrada no catálogo." });
    }
    
    res.status(200).json(product);
});

// Inicia o servidor na porta definida
app.listen(PORT, () => {
    console.log(`✅ Product Service rodando na porta ${PORT}`);
});