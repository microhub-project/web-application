# MicroHub — Configuração e execução do Tauri Desktop

Este guia explica como preparar um computador **Windows ou macOS** para executar o aplicativo MicroHub como uma aplicação Desktop utilizando Tauri.

A execução de desenvolvimento é realizada pelo comando:

```bash
npm run tauri dev
```

> **Importante:** o Tauri empacota a interface do MicroHub em uma aplicação Desktop. O backend Node.js, o banco de dados e os serviços auxiliares continuam sendo executados separadamente. Para utilizar as funcionalidades que dependem desses serviços, eles precisam estar disponíveis e acessíveis pela aplicação.

---

## 1. O que será necessário

Todos os integrantes precisam ter:

- **Node.js LTS e npm:** https://nodejs.org/
- **Rust (`rustup`):** https://www.rust-lang.org/tools/install
- **Git:** https://git-scm.com/

Além disso, os requisitos variam conforme o sistema operacional:

### Windows

- **Microsoft C++ Build Tools:** https://visualstudio.microsoft.com/visual-cpp-build-tools/
  - Durante a instalação, selecione a carga de trabalho **Desenvolvimento para desktop com C++** (*Desktop development with C++*).
- **Microsoft Edge WebView2 Runtime:** https://developer.microsoft.com/microsoft-edge/webview2/
  - Geralmente já está instalado no Windows 10 e Windows 11.

### macOS

- **Xcode Command Line Tools**, instaladas pelo Terminal com:

```bash
xcode-select --install
```

> Para executar a versão Desktop no macOS, normalmente as Xcode Command Line Tools são suficientes. O Xcode completo é necessário para desenvolver ou compilar a versão para iOS.

**Não é necessário instalar Android Studio, Android SDK, NDK ou Java para executar a versão Desktop.** Esses componentes são utilizados no fluxo de desenvolvimento Android.

---

# PARTE A — CONFIGURAÇÃO NO WINDOWS

## 2. Instalar os programas necessários

Instale os seguintes programas:

1. **Node.js LTS:** https://nodejs.org/
2. **Rust:** https://www.rust-lang.org/tools/install
3. **Microsoft C++ Build Tools:** https://visualstudio.microsoft.com/visual-cpp-build-tools/
4. **Microsoft Edge WebView2 Runtime:** https://developer.microsoft.com/microsoft-edge/webview2/

Durante a instalação do Microsoft C++ Build Tools:

1. Abra o instalador do Visual Studio.
2. Selecione a carga de trabalho **Desenvolvimento para desktop com C++** (*Desktop development with C++*).
3. Confirme a instalação dos componentes recomendados, incluindo o compilador MSVC e o Windows SDK.
4. Finalize a instalação.

O WebView2 Runtime é utilizado pelo Tauri para exibir a interface web dentro da janela Desktop. Nas versões atuais do Windows 10 e 11, ele normalmente já está disponível.

## 3. Configurar o Rust no Windows

Se ainda não instalou o Rust, utilize o instalador oficial:

https://www.rust-lang.org/tools/install

Durante a instalação, escolha a toolchain padrão **MSVC**.

Depois, abra um novo PowerShell e execute:

```powershell
rustup default stable-msvc
```

Confira a instalação:

```powershell
rustc --version
cargo --version
rustup show
```

O Rust é utilizado pelo Tauri para compilar a parte nativa da aplicação Desktop.

## 4. Conferir as ferramentas no Windows

Abra um novo PowerShell e execute:

```powershell
node -v
npm -v
rustc --version
cargo --version
```

Se todos os comandos retornarem suas respectivas versões, as ferramentas principais estão disponíveis.

---

# PARTE B — CONFIGURAÇÃO NO macOS

## 5. Instalar os programas necessários no Mac

Instale:

1. **Node.js LTS:** https://nodejs.org/
2. **Rust:** https://www.rust-lang.org/tools/install

Em seguida, abra o Terminal e instale as ferramentas de linha de comando da Apple:

```bash
xcode-select --install
```

Siga as instruções exibidas pelo macOS.

Confira a instalação:

```bash
xcode-select -p
```

O comando deve retornar o caminho das ferramentas de desenvolvimento da Apple.

## 6. Instalar e configurar o Rust no macOS

No Terminal, execute o instalador oficial do Rust:

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

Siga as instruções do instalador. Depois, carregue o ambiente do Rust:

```bash
source "$HOME/.cargo/env"
```

Confira a instalação:

```bash
rustc --version
cargo --version
rustup show
```

Se o comando `rustc` não for encontrado em uma nova sessão do Terminal, carregue novamente o ambiente:

```bash
source "$HOME/.cargo/env"
```

Para que o caminho do Rust seja carregado automaticamente nas próximas sessões do shell, confira se o arquivo `~/.zshrc` contém:

```bash
. "$HOME/.cargo/env"
```

Se não existir, adicione essa linha ao arquivo:

```bash
nano ~/.zshrc
```

Salve com `Ctrl + O`, pressione Enter e saia com `Ctrl + X`. Depois, carregue as configurações:

```bash
source ~/.zshrc
```

## 7. Conferir as ferramentas no macOS

No Terminal, execute:

```bash
node -v
npm -v
rustc --version
cargo --version
xcode-select -p
```

Se todos os comandos retornarem as informações esperadas, o ambiente básico está preparado.

---

# PARTE C — BAIXAR E PREPARAR O PROJETO

## 8. Baixar o projeto

Clone o repositório, caso ainda não tenha feito isso:

```bash
git clone URL_DO_REPOSITORIO
cd NOME_DO_REPOSITORIO
git switch tauri
```

Substitua `URL_DO_REPOSITORIO` pelo endereço real do repositório e `NOME_DO_REPOSITORIO` pelo nome da pasta criada.

Se o projeto já estiver na máquina, entre na pasta do repositório e atualize a branch:

```bash
git switch tauri
git pull
```

## 9. Instalar as dependências do frontend

Entre na pasta do frontend, onde está localizado o `package.json`:

```bash
cd web-application
```

Instale as dependências:

```bash
npm install
```

Aguarde a instalação terminar antes de executar o Tauri.

## 10. Conferir o comando do Tauri no package.json

Abra o arquivo `package.json`, localizado na pasta `web-application`, e confira se a seção `scripts` contém o comando do Tauri:

```json
"scripts": {
    "tauri": "tauri"
}
```

Se o script já existir, não é necessário adicioná-lo novamente.

Esse script permite executar os comandos do Tauri por meio do npm.

> Não substitua os demais scripts do projeto. Caso precise adicionar o script `tauri`, preserve os comandos que já existem no `package.json`.

---

# PARTE D — EXECUTAR O MICROHUB NO DESKTOP

## 11. Iniciar a aplicação

Sempre execute o comando a partir da pasta `web-application`, onde está o `package.json`.

Execute:

```bash
npm run tauri dev
```

O comando inicia o ambiente de desenvolvimento do Tauri. Durante a inicialização, o projeto:

1. Executa o servidor de desenvolvimento do frontend, conforme a configuração do Tauri.
2. Compila a parte nativa da aplicação em Rust, quando necessário.
3. Abre uma janela Desktop com a interface do MicroHub.
4. Mantém o ambiente de desenvolvimento ativo para acompanhar as alterações nos arquivos.

A primeira execução pode demorar mais, pois o Rust precisa baixar e compilar as dependências necessárias.

> **Importante:** mantenha o terminal aberto enquanto estiver utilizando o aplicativo. Para encerrar a execução, pressione `Ctrl + C` no terminal.

### 11.1. Executar no Windows

Abra o PowerShell na pasta `web-application` e execute:

```powershell
npm run tauri dev
```

Se ocorrer um erro relacionado ao compilador, linker ou MSVC, confira se a carga de trabalho **Desenvolvimento para desktop com C++** está instalada no Microsoft C++ Build Tools.

Se ocorrer um erro relacionado ao WebView2, verifique se o Microsoft Edge WebView2 Runtime está instalado.

### 11.2. Executar no macOS

Abra o Terminal na pasta `web-application` e execute:

```bash
npm run tauri dev
```

Se ocorrer um erro relacionado às ferramentas de compilação da Apple, instale ou atualize as Xcode Command Line Tools:

```bash
xcode-select --install
```

Confira o caminho das ferramentas:

```bash
xcode-select -p
```

---

# PARTE E — CONEXÃO COM O BACKEND

## 12. Configurar o acesso à API

O aplicativo Desktop é executado no próprio computador. Portanto, quando o backend Node.js estiver rodando na mesma máquina, o endereço local poderá ser utilizado:

```text
http://localhost:3333
```

Se o backend estiver em outro computador da rede, utilize o IPv4 desse computador:

```text
http://IP_DO_COMPUTADOR:3333
```

O endereço utilizado pelo frontend deve corresponder ao ambiente em que a aplicação está sendo executada.

No projeto, confira o arquivo:

```text
public/js/api-config.js
```

A configuração deve direcionar as requisições para o endereço correto da API no ambiente Desktop.

> A configuração exata depende da lógica de detecção de ambiente já implementada no projeto. Não substitua o conteúdo completo do arquivo sem conferir as condições utilizadas para diferenciar navegador, Desktop e Android.

## 13. Iniciar o backend e os serviços auxiliares

O Tauri não inicia automaticamente o backend Node.js, o banco de dados ou os demais serviços do MicroHub.

Inicie esses componentes separadamente, conforme as instruções de execução do backend do projeto.

O backend deve estar disponível na porta configurada pela aplicação — neste ambiente, a porta `3333`.

Se o backend estiver na mesma máquina, confirme que ele responde localmente:

```text
http://localhost:3333
```

Se estiver em outra máquina, confirme que ela permite conexões pela rede e que o firewall não está bloqueando a porta utilizada.

---

# PARTE F — SOLUÇÃO DE PROBLEMAS

## 14. O comando `npm run tauri dev` não é reconhecido

Confira se está na pasta `web-application`:

```bash
npm install
```

Depois, confira se o `package.json` possui:

```json
"tauri": "tauri"
```

na seção `scripts`.

## 15. Erro de compilação no Windows

Verifique se:

- O Microsoft C++ Build Tools está instalado.
- A carga de trabalho **Desenvolvimento para desktop com C++** foi selecionada.
- O Windows SDK está instalado.
- O WebView2 Runtime está disponível.

Após instalar os componentes ausentes, feche e abra novamente o terminal e tente:

```powershell
npm run tauri dev
```

## 16. Erro de ferramentas de desenvolvimento no macOS

Verifique se as Xcode Command Line Tools estão instaladas:

```bash
xcode-select -p
```

Se necessário, execute:

```bash
xcode-select --install
```

Também confira se o Rust está disponível:

```bash
rustc --version
cargo --version
```

## 17. A janela abre, mas os dados não carregam

A interface do MicroHub pode abrir normalmente mesmo quando o backend não está disponível.

Confira:

- Se o backend Node.js está em execução.
- Se o banco de dados está disponível.
- Se os serviços auxiliares necessários estão ativos.
- Se o endereço da API em `public/js/api-config.js` está correto.
- Se a porta `3333` está acessível.

---

# PARTE G — CHECKLIST RÁPIDO

## Preparação geral

- [ ] Node.js e npm instalados.
- [ ] Rust instalado.
- [ ] Repositório do MicroHub baixado.
- [ ] Branch `tauri` selecionada.
- [ ] Dependências instaladas com `npm install`.
- [ ] Script `"tauri": "tauri"` disponível no `package.json`.

## Windows

- [ ] Microsoft C++ Build Tools instalado.
- [ ] Carga de trabalho Desenvolvimento para desktop com C++ instalada.
- [ ] Windows SDK instalado.
- [ ] WebView2 Runtime disponível.

## macOS

- [ ] Xcode Command Line Tools instaladas.
- [ ] Rust disponível no Terminal.
- [ ] Node.js e npm disponíveis no Terminal.

## Execução

- [ ] Backend e banco de dados disponíveis.
- [ ] Endereço da API configurado corretamente.
- [ ] Terminal aberto na pasta `web-application`.
- [ ] Aplicação iniciada com `npm run tauri dev`.

---

## Referências oficiais

- [Tauri v2 — Pré-requisitos](https://v2.tauri.app/start/prerequisites/)
- [Tauri v2 — Desenvolvimento](https://v2.tauri.app/develop/)
- [Tauri v2 — Configuração](https://v2.tauri.app/reference/config/)
- [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/)
- [Microsoft Edge WebView2](https://developer.microsoft.com/microsoft-edge/webview2/)
- [Xcode Command Line Tools](https://developer.apple.com/xcode/resources/)
- [Rust](https://www.rust-lang.org/tools/install)
- [Node.js](https://nodejs.org/)
