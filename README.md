# Sistema de E-commerce: Marmitas Fitness (Arquitetura de Microsserviços)

**Aluno:** Thaynan Ferreira Souza  
**Matrícula:** CP3032086  
**Disciplina:** Arquitetura de Microsserviços (Turma B)

Este repositório contém a implementação prática de um sistema de e-commerce baseado na arquitetura de microsserviços, com o tema de venda de marmitas fitness. O projeto foi decomposto em cinco serviços independentes que se comunicam exclusivamente via API REST (HTTP).

## 🚀 Pré-requisitos para execução

Para rodar este projeto na sua máquina, você precisará ter instalado:
* **Node.js** (versão 18 ou superior recomendada)
* **NPM** (Gerenciador de pacotes do Node)
* **Postman, Insomnia ou Thunder Client** (para testar as requisições da API)

## 📦 Descrição e Portas dos Serviços

O sistema é composto por 5 microsserviços. Cada um possui sua própria persistência isolada em memória e roda em uma porta específica do `localhost`:

1. **Product Service (Porta 3001):** Serviço de Catálogo. Gerencia as marmitas disponíveis no sistema (nome, descrição e preço). Não possui conhecimento sobre o estoque ou pedidos.
2. **User Service (Porta 3002):** Serviço de Usuários. Responsável por gerenciar o cadastro dos clientes.
3. **Order Service (Porta 3003):** Serviço de Pedidos. É o orquestrador do sistema. Cria o pedido, consulta o catálogo, verifica o estoque e aciona o pagamento.
4. **Inventory Service (Porta 3004):** Serviço de Estoque. Controla a quantidade física de marmitas disponíveis e realiza a baixa após a confirmação do pagamento.
5. **Payment Service (Porta 3005):** Serviço de Pagamento. Simula o processamento e a aprovação do pagamento dos pedidos.

## 🛠️ Instruções para inicializar cada serviço

Como a arquitetura é distribuída, você precisará abrir **5 abas separadas no seu terminal** (uma para cada serviço).

Siga o passo a passo abaixo para cada pasta (`product-service`, `user-service`, `order-service`, `inventory-service` e `payment-service`):

1. Abra o terminal e navegue até a pasta do serviço:
   ```bash
   cd nome-da-pasta-do-servico

2. Instale as dependências do Express:

   ```bash
npm install

3. Inicie o servidor Node.js:

   ```bash
node index.js


Aguarde a mensagem de confirmação (ex: ✅ Product Service rodando na porta 3001). 
Repita o processo até que todos os 5 terminais estejam rodando simultaneamente.

🧪 Como testar (Evidência de Funcionamento)
Junto a este repositório, há um arquivo exportado de coleção de requisições (Postman/Insomnia/Thunder Client). 
Importe-o no seu software para reproduzir o fluxo completo:

Consulte as marmitas disponíveis (GET http://localhost:3001/products).

Crie um pedido no Maestro (POST http://localhost:3003/orders), passando o ID do usuário e o ID do produto.

O terminal do Order Service mostrará a comunicação ocorrendo em background (verificação de estoque, cálculo de preço e aprovação de pagamento).

Verifique a baixa automática no estoque (GET http://localhost:3004/inventory/prod_1).