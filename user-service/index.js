const express = require('express');
const app = express();
app.use(express.json());

// Rodando na porta 3002 para não dar conflito com o catálogo (3001)
const PORT = 3002;

// Banco de Dados em memória para Usuários
let users = [
    {
        id: "usr_1",
        name: "Thaynan",
        email: "thaynan@email.com",
        phone: "19999999999"
    }
];

// 1. Rota para cadastrar um novo usuário (POST /users)
app.post('/users', (req, res) => {
    const { name, email, phone } = req.body;
    
    const newUser = {
        id: `usr_${users.length + 1}`,
        name,
        email,
        phone
    };
    
    users.push(newUser);
    res.status(201).json(newUser);
});

// 2. Rota para buscar um usuário pelo ID (GET /users/:id)
app.get('/users/:id', (req, res) => {
    const user = users.find(u => u.id === req.params.id);
    
    if (!user) {
        return res.status(404).json({ error: "Usuário não encontrado." });
    }
    
    res.status(200).json(user);
});

// Inicia o servidor
app.listen(PORT, () => {
    console.log(`✅ User Service rodando na porta ${PORT}`);
});