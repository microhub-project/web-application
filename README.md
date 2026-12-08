<img src="https://drive.google.com/thumbnail?id=1F9ZayTh5WS-dyqXuZ1eFlD7_pl5naQwv&sz=w1000" alt="Logo MicroHub" width="500">

# Web Application

## Sobre o projeto

O Web Application é o sistema web do projeto [MicroHub](https://github.com/microhub-project), uma plataforma de monitoramento voltada para aplicações de e-commerce baseadas em microsserviços, que enfrentam períodos de alta demanda, como a Black Friday. Ele é composto por três partes principais:

- Site institucional
- Aplicação web (front-end)
- API (back-end)

```
Navegador  ──►  API Node.js/Express  ──►  MySQL (cadastros e alertas)
(HTML + JS)          │
                     ├──►  AWS S3  (históricos de métricas e relatórios em PDF)
                     └──►  Gmail SMTP  (e-mails de contato e códigos de ativação)

Navegador  ──►  FinOps Predictability  (predições de custo e capacidade)
```

### Site institucional

A página inicial (`index.html`) apresenta a plataforma e conta com uma seção de perguntas frequentes. É a porta de entrada para o login e o cadastro de novos usuários.

### Aplicação web

O diretório `public/app` reúne as telas utilizadas após o login. O menu exibe apenas as telas permitidas ao **cargo** do usuário:

| Tela | Descrição | Cargos com acesso |
|------|-----------|-------------------|
| Dashboard | Visão geral: total de instâncias, componentes mais alertados, resumo e volume de alertas, horário de pico | Todos |
| Relatórios | Visão geral de funcionários e instâncias, ranking de alertas e download do relatório em PDF | Gerente TI |
| Análise de instância | Métricas detalhadas de cada instância ao longo do tempo | Gerente TI, DevOps |
| Alertas | Listagem, resolução e conclusão dos alertas | Gerente TI, DevOps |
| Finanças | Custos e previsibilidade de uso da infraestrutura, com análise anual e predições | Gerente TI, FinOps |
| Análise individual | Análise de utilização (sub e super utilização) e custos por instância | Gerente TI, FinOps |
| Microsserviços | Cadastro e gerenciamento dos microsserviços | Gerente TI, DevOps |
| Instâncias | Cadastro e gerenciamento das instâncias, componentes monitorados e volumes | Gerente TI, DevOps |
| Usuários | Gerenciamento dos usuários da empresa | Gerente TI |
| Códigos de ativação | Envio e gerenciamento dos códigos usados no cadastro de novos usuários | Gerente TI |
| Lixeira | Recuperação ou exclusão definitiva de instâncias, microsserviços, componentes, usuários e volumes | Gerente TI |

As telas de **Finanças** consomem o microsserviço [FinOps Predictability](https://github.com/microhub-project/finops-predictability), e as telas de **Análise individual** e **Análise de instância** utilizam o histórico de métricas gerado pelo [Python MicroHub](https://github.com/microhub-project/python-microhub). O download dos relatórios em PDF utiliza os arquivos gerados pelo [Reports Generator](https://github.com/microhub-project/reports-generator).

### API

A API (`app.js`) é construída com **Express** e segue a organização `routes → controllers → models` (e `services`, para regras que consomem arquivos ou o S3). Com exceção de `/usuarios/cadastrar`, `/usuarios/autenticar` e `/mailer/send`, **todas as rotas exigem um token JWT** no cabeçalho `Authorization: Bearer {token}`. O token é gerado no login e carrega o usuário, a empresa e o cargo, de modo que cada consulta retorna apenas os dados da empresa de quem está autenticado.

| Rota base | Descrição |
|-----------|-----------|
| `/usuarios` | Cadastro (mediante código de ativação), login, listagem, pesquisa, atualização e exclusão de usuários |
| `/mailer` | Envio do e-mail de confirmação de contato |
| `/code` | Envio por e-mail, listagem, edição e desativação dos códigos de ativação |
| `/microservices` | Listagem, cadastro, atualização e exclusão de microsserviços e consulta de suas instâncias |
| `/instances` | Listagem, cadastro, atualização e exclusão de instâncias, volumes, componentes monitorados e tipos, além das métricas de cada instância |
| `/alerts` | Listagem, resumo, ranking, resolução e conclusão de alertas |
| `/dashboard` | Dados consolidados do dashboard |
| `/finance-individual` | Custos e utilização por instância, a partir do histórico de métricas |
| `/reports` | Dados dos relatórios e geração de link temporário (60 segundos) para o download do PDF no S3 |
| `/lixeira` | Listagem, recuperação e exclusão definitiva dos itens removidos |

#### Cargos

| Valor | Cargo |
|-------|-------|
| `0` | Novo parceiro |
| `1` | Gerente TI |
| `2` | FinOps |
| `3` | DevOps |

O cargo do usuário é definido pelo código de ativação utilizado no cadastro.

### Banco de dados

O diretório `src/database` contém os scripts do banco de dados MySQL:

- `db.sql`: cria o banco `microhub` (**apagando o anterior, caso exista**) e as tabelas `empresa`, `usuario`, `codigo_ativacao`, `microsservico`, `instancia`, `tipo`, `componente`, `instancia_tem_componente`, `volume` e `alerta`;
- `data.sql`: popula o banco com dados de exemplo (empresas, usuários, instâncias, alertas etc.).

## Tecnologias

- Node.js (ES Modules)
- Express
- MySQL (mysql2)
- JSON Web Token (jsonwebtoken) e bcryptjs
- Nodemailer
- AWS SDK for JavaScript v3 (S3)
- HTML, CSS e JavaScript
- Tailwind CSS `4`
- Vite

## Como utilizar

Após clonar o repositório, siga os passos abaixo para utilizar o sistema.

**Pré-requisitos:**
- [Node.js](https://nodejs.org/) e npm;
- Banco de dados `MySQL` em execução;
- Uma conta Gmail com **senha de app**, para o envio de e-mails;
- Um bucket S3 e credenciais da AWS com permissão de leitura (`s3:GetObject`) nele, caso utilize os históricos e relatórios reais.

1. Execute o comando abaixo para instalar todas as dependências do projeto;
    ```
    npm install
    ```
2. Acesse o diretório `src/database` e execute os arquivos `db.sql` e `data.sql` no MySQL;
3. Utilize o arquivo `.env.example` como base para criar **um novo arquivo** `.env.dev` na raiz do projeto e preencher as variáveis de ambiente (veja a tabela abaixo);
4. Gere o arquivo de estilos das telas da aplicação, que não é versionado (`public/tailwind/output.css`);
    ```
    npx @tailwindcss/cli -i ./public/tailwind/input.css -o ./public/tailwind/output.css
    ```
5. Inicie o projeto em modo de desenvolvimento.
    ```
    npm run dev
    ```

O comando do passo 5 inicia o front-end com o **Vite** em [http://localhost:5173](http://localhost:5173) e a API com o **nodemon**. Cada parte também pode ser iniciada separadamente com `npm run dev:client` e `npm run dev:server`. Para executar apenas a API, utilize `npm start`.

> O Vite encaminha as chamadas à API para `http://localhost:3333`. Portanto, defina `APP_PORT=3333` no `.env.dev`, ou ajuste o proxy em `vite.config.js`.

### Variáveis de ambiente

| Variável | Descrição |
|----------|-----------|
| `AMBIENTE_PROCESSO` | Nome do ambiente exibido no console ao iniciar a API |
| `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USER`, `DB_PASSWORD` | Dados de conexão com o MySQL |
| `APP_HOST`, `APP_PORT` | Host e porta da API |
| `SMTP_USER`, `SMTP_PASS` | E-mail de envio e senha de app (Gmail) |
| `JWT_SECRET` | Chave secreta para assinar os tokens JWT |
| `JWT_EXPIRATION` | Tempo de validade do token (exemplo: `1h`) |
| `AWS_REGION` | Região do S3 (padrão: `us-east-1`) |
| `S3_BUCKET` | Bucket com os históricos de métricas |
| `S3_HISTORICAL_PREFIX` | Prefixo dos históricos no bucket (padrão: `03-client-gold`) |
| `FINANCE_INDIVIDUAL_SOURCE` | Use `local` para ler o histórico de exemplo em `src/data/microhub_historical.json`, sem acessar o S3 |
| `AWS_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SESSION_TOKEN` | Bucket e credenciais utilizados pela rota de download dos relatórios em PDF (`/reports/download-url`) |

> Caso a senha do banco contenha caracteres especiais, insira-a entre aspas. O arquivo `.env.dev` já está no `.gitignore`, **não o envie para o repositório**.
>
> A API lê o arquivo `.env.dev` quando a variável `ambiente_processo` do `app.js` está como `desenvolvimento` (valor atual) e o arquivo `.env` quando está como `producao`. Para alterar o ambiente, edite o `app.js`.

## Estrutura do projeto

```
web-application
├── app.js                       # Ponto de entrada da API (Express)
├── index.html                   # Site institucional
├── vite.config.js               # Vite, Tailwind e proxy para a API
├── package.json
├── .env.example                 # Modelo das variáveis de ambiente
├── public
│   ├── app                      # Telas da aplicação (cada pasta tem index.html e script.js)
│   │   ├── alerts, analysis, codes, finances, instance-analysis,
│   │   │   instances, microservices, reports, trash, users
│   │   └── index.html           # Dashboard
│   ├── js                       # Sessão e permissões por cargo, toasts e utilitários
│   ├── tailwind                 # Entrada do Tailwind (input.css)
│   └── assets                   # Imagens
└── src
    ├── routes                   # Definição das rotas
    ├── controllers              # Regras de negócio e respostas da API
    ├── models                   # Consultas SQL
    ├── services                 # Leitura do histórico e métricas (S3 ou arquivo local)
    ├── database                 # Conexão com o MySQL e scripts db.sql e data.sql
    ├── data                     # Histórico de métricas de exemplo
    └── authMiddleware.js        # Validação do token JWT
```

## Equipe MicroHub

- [Amanda Cardoso Reys](https://github.com/amandareys)
- [Andy Lin Araujo](https://github.com/Andylinaraujo)
- [Gabriel Matias da Palma](https://github.com/GabrielMatiasDaPalma)
- [Juan Oliveira Rodrigues](https://github.com/Juan-Oliveira-Rodrigues)
- [Lucas Raphael Garcia Quinália](https://github.com/lucasquinalia)
- [Yuri Aguilera Proença](https://github.com/aguilera-yuri)