# MicroHub --- Configuração e execução do Tauri para Android

Este guia explica como preparar um computador **Windows ou macOS** para
gerar e instalar o aplicativo Android do MicroHub utilizando Tauri.

> **Importante:** o Tauri empacota a interface do MicroHub em um
> aplicativo Android. O backend Node.js, o banco de dados e os serviços
> auxiliares continuam sendo executados separadamente. Para testar o
> aplicativo, esses serviços precisam estar disponíveis na rede.

## 1. O que será necessário

Todos os integrantes precisam ter:

-   Node.js LTS e npm --- https://nodejs.org/
-   Rust (`rustup`) --- https://www.rust-lang.org/tools/install
-   Android Studio --- https://developer.android.com/studio
-   Android SDK, Platform-Tools, Build-Tools, Command-line Tools e NDK.
-   Java JDK 17 ou o JDK compatível disponibilizado pelo Android Studio
    (neste guia, utilizaremos o JBR incluído no Android Studio quando
    disponível).

Além disso:

-   **Windows:** Microsoft C++ Build Tools com a carga de trabalho
    *Desenvolvimento para desktop com C++*. O WebView2 Runtime também é
    necessário e já costuma estar presente no Windows 10/11.
-   **macOS:** Xcode Command Line Tools. Para desenvolver também para
    iOS, é necessário instalar o Xcode completo.

Os passos a seguir estão separados por sistema operacional. Depois da
configuração inicial, os comandos de instalação das dependências do
projeto, build e geração do APK são praticamente os mesmos.

------------------------------------------------------------------------

# PARTE A --- CONFIGURAÇÃO NO WINDOWS

## 2. Instalar os programas necessários

Instale:

1.  **Node.js LTS:** https://nodejs.org/
2.  **Rust:** https://www.rust-lang.org/tools/install
3.  **Microsoft C++ Build Tools:**
    https://visualstudio.microsoft.com/visual-cpp-build-tools/
    -   Durante a instalação, selecione a carga de trabalho
        **Desenvolvimento para desktop com C++** (*Desktop development
        with C++*).
4.  **Android Studio:** https://developer.android.com/studio

O Tauri utiliza o WebView2 no Windows. Ele já está presente na maioria
das instalações do Windows 10 e 11.

## 3. Configurar o Android Studio no Windows

Abra o Android Studio e acesse:

**More Actions → SDK Manager**

Na aba **SDK Platforms**, instale pelo menos uma plataforma Android
compatível com o projeto.

Na aba **SDK Tools**, marque e instale:

-   Android SDK Platform-Tools
-   Android SDK Build-Tools
-   Android SDK Command-line Tools (latest)
-   NDK (Side by side)

### Versão do NDK

Na máquina utilizada como referência para este projeto, foi utilizado o
NDK:

``` text
30.0.16248370
```

Para reproduzir o ambiente de build, instale essa mesma versão em **SDK
Tools → NDK (Side by side)**. Caso utilize outra versão, ajuste o
caminho de `NDK_HOME`.

### Localização do Android SDK

O caminho utilizado na máquina de referência foi:

``` text
C:\android\sdk
```

O Android Studio também pode instalar o SDK em outro diretório, por
exemplo:

``` text
C:\Users\SEU_USUARIO\AppData\Local\Android\Sdk
```

Confira o caminho exibido em **SDK Manager → Android SDK Location**.

## 4. Configurar as variáveis de ambiente no Windows

Abra o PowerShell e execute os comandos abaixo, ajustando os caminhos
conforme a instalação da sua máquina.

Exemplo com os caminhos da máquina de referência:

``` powershell
[Environment]::SetEnvironmentVariable("JAVA_HOME", "C:\Program Files\Java\jdk-17", "User")

[Environment]::SetEnvironmentVariable("ANDROID_HOME", "C:\android\sdk", "User")

[Environment]::SetEnvironmentVariable("NDK_HOME", "C:\android\sdk\ndk\30.0.16248370", "User")
```

> Se utilizar o JDK incluído no Android Studio, `JAVA_HOME` deve apontar
> para a pasta raiz do JDK, e não para a pasta `bin`.

Adicione as ferramentas do Rust e do Android ao `PATH` do usuário, sem
apagar os caminhos existentes:

``` powershell
$userPath = [Environment]::GetEnvironmentVariable("Path", "User")

$novosCaminhos = @(
    "$env:USERPROFILE\.cargo\bin",
    "C:\android\sdk\platform-tools"
)

foreach ($caminho in $novosCaminhos) {
    if ($userPath -notlike "*$caminho*") {
        $userPath = "$userPath;$caminho"
    }
}

[Environment]::SetEnvironmentVariable("Path", $userPath, "User")
```

Se o SDK estiver em outro local, substitua
`C:\android\sdk\platform-tools` pelo caminho correto.

**Feche e abra novamente o PowerShell** para carregar as variáveis.

Confira:

``` powershell
java -version
node -v
npm -v
rustc --version
cargo --version
adb version
```

Confira também:

``` powershell
$env:JAVA_HOME
$env:ANDROID_HOME
$env:NDK_HOME
```

## 5. Configurar o Rust no Windows

Se ainda não instalou o Rust, utilize o instalador do `rustup`:

https://www.rust-lang.org/tools/install

No instalador, escolha a toolchain padrão **MSVC**. Depois, abra um novo
PowerShell e execute:

``` powershell
rustup default stable-msvc
```

Adicione os targets Android:

``` powershell
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
```

O target utilizado para gerar o APK destinado à maioria dos celulares
Android atuais é `aarch64`.

------------------------------------------------------------------------

# PARTE B --- CONFIGURAÇÃO NO macOS

## 6. Instalar os programas necessários no Mac

Instale:

1.  **Node.js LTS:** https://nodejs.org/
2.  **Android Studio:** https://developer.android.com/studio
3.  **Rust:** https://www.rust-lang.org/tools/install

Abra o Terminal do macOS e instale as ferramentas de linha de comando da
Apple:

``` bash
xcode-select --install
```

Siga a janela de instalação que aparecer.

> Para gerar somente o APK Android, normalmente as Xcode Command Line
> Tools são suficientes como ferramentas da Apple. O Xcode completo é
> necessário se o integrante também for desenvolver ou compilar a versão
> para iOS.

Depois da instalação, confira:

``` bash
xcode-select -p
```

## 7. Configurar o Android Studio no macOS

Abra o Android Studio e acesse:

**Android Studio → Settings (ou Preferences) → Languages & Frameworks →
Android SDK**

Na aba **SDK Platforms**, instale pelo menos uma plataforma Android
compatível com o projeto.

Na aba **SDK Tools**, marque e instale:

-   Android SDK Platform-Tools
-   Android SDK Build-Tools
-   Android SDK Command-line Tools (latest)
-   NDK (Side by side)

### Versão do NDK

A versão utilizada como referência neste projeto foi:

``` text
30.0.16248370
```

Instale essa versão em **SDK Tools → SDK Tools → NDK (Side by side)**,
se estiver disponível. Caso utilize outra versão, ajuste `NDK_HOME` no
comando abaixo.

### Caminho do Android SDK no macOS

O caminho padrão costuma ser:

``` text
$HOME/Library/Android/sdk
```

Confira o caminho em **Android Studio → Settings/Preferences → Android
SDK**.

## 8. Configurar as variáveis de ambiente no macOS

O Android Studio inclui um JDK próprio (JBR). Para utilizar esse JDK,
execute no Terminal:

``` bash
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
```

Configure também o Android SDK e o NDK. Considerando o caminho padrão e
a versão de referência do NDK:

``` bash
export ANDROID_HOME="$HOME/Library/Android/sdk"
export NDK_HOME="$ANDROID_HOME/ndk/30.0.16248370"
```

Adicione as ferramentas ao `PATH`:

``` bash
export PATH="$HOME/.cargo/bin:$ANDROID_HOME/platform-tools:$PATH"
```

Esses comandos configuram as variáveis apenas na sessão atual do
Terminal. Para mantê-las nas próximas sessões, grave-as no arquivo de
configuração do shell. O macOS normalmente utiliza `zsh`:

``` bash
nano ~/.zshrc
```

Adicione ao final do arquivo:

``` bash
export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
export ANDROID_HOME="$HOME/Library/Android/sdk"
export NDK_HOME="$ANDROID_HOME/ndk/30.0.16248370"
export PATH="$HOME/.cargo/bin:$ANDROID_HOME/platform-tools:$PATH"
```

Salve com `Ctrl + O`, pressione Enter e saia com `Ctrl + X`.

Carregue as configurações:

``` bash
source ~/.zshrc
```

> Se o Android Studio estiver instalado em outro local, ou se o SDK/NDK
> estiver em outro diretório, ajuste os caminhos. Se a versão do NDK
> instalada for diferente, substitua `30.0.16248370` pela pasta
> correspondente dentro de `ndk`.

Confira as configurações:

``` bash
echo $JAVA_HOME
echo $ANDROID_HOME
echo $NDK_HOME

java -version
node -v
npm -v
adb version
```

## 9. Instalar e configurar o Rust no macOS

No Terminal, execute o instalador oficial do Rust:

``` bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
```

Siga as instruções do instalador. Depois, carregue o ambiente do Rust:

``` bash
source "$HOME/.cargo/env"
```

Adicione os targets Android:

``` bash
rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
```

Confira a instalação:

``` bash
rustc --version
cargo --version
rustup show
```

------------------------------------------------------------------------

# PARTE C --- PROCEDIMENTOS COMUNS (WINDOWS E macOS)

## 10. Baixar o projeto e instalar as dependências

Clone o repositório, caso ainda não tenha feito isso, e entre na branch
`tauri`:

``` bash
git clone URL_DO_REPOSITORIO
cd NOME_DO_REPOSITORIO
git switch tauri
```

Se o projeto já estiver na máquina:

``` bash
git switch tauri
git pull
```

Entre na pasta do frontend, onde está o `package.json`:

``` bash
cd web-application
```

Instale as dependências:

``` bash
npm install
```

## 11. Inicializar o projeto Android do Tauri

Na pasta `web-application`, execute:

``` bash
npx tauri android init
```

Esse comando prepara a estrutura Android do Tauri. Normalmente, só
precisa ser executado na primeira configuração da cópia local do
projeto.

Se a pasta `src-tauri/gen/android` já existir e estiver configurada, não
é necessário inicializar novamente.

## 12. Configurar o acesso ao backend no celular

O aplicativo Android não consegue acessar o `localhost` do computador
usando `localhost`, porque, dentro do celular, esse endereço aponta para
o próprio aparelho.

Para testar o APK na rede local, o celular precisa acessar o IP do
computador na rede Wi-Fi.

### 12.1 Descobrir o IP do computador

**Windows --- PowerShell:**

``` powershell
ipconfig
```

Procure o endereço IPv4 do adaptador Wi-Fi conectado à mesma rede do
celular.

**macOS --- Terminal:**

``` bash
ipconfig getifaddr en0
```

Esse comando normalmente retorna o IP da interface Wi-Fi. Se não
retornar nada, confira as interfaces disponíveis:

``` bash
networksetup -listallhardwareports
```

Identifique a interface Wi-Fi e consulte o IP dela. Por exemplo, se for
`en1`:

``` bash
ipconfig getifaddr en1
```

Exemplo de endereço:

``` text
192.168.0.14
```

### 12.2 Conferir o arquivo de configuração da API

No arquivo:

``` text
public/js/api-config.js
```

Confira o endereço configurado para o aplicativo Android. Exemplo:

``` javascript
const API_BASE = estaNoAplicativo
    ? "http://192.168.0.14:3333"
    : "";
```

**Substitua `192.168.0.14` pelo IPv4 do computador de cada integrante.**
Não é necessário alterar esse endereço para o uso normal no navegador.

### 12.3 Permitir que o celular alcance o backend

O backend Node.js precisa estar em execução e escutando em todas as
interfaces de rede. No `app.js`, a inicialização do servidor deve
utilizar:

``` javascript
app.listen(PORTA_APP, "0.0.0.0", function () {
```

O backend deve utilizar a porta configurada no projeto (neste ambiente,
`3333`).

Se o Firewall do Windows bloquear a conexão, abra o PowerShell como
administrador e execute:

``` powershell
New-NetFirewallRule -DisplayName "MicroHub API 3333" -Direction Inbound -Protocol TCP -LocalPort 3333 -Action Allow
```

No macOS, verifique se o Firewall não está bloqueando as conexões
recebidas para o processo Node.js. Se houver bloqueio, permita as
conexões recebidas para o Node.js nas configurações de Firewall do
macOS.

O computador e o celular precisam estar conectados à mesma rede Wi-Fi.

Para conferir a conectividade, abra o navegador do celular e acesse:

``` text
http://IP_DO_COMPUTADOR:3333
```

Por exemplo:

``` text
http://192.168.0.14:3333
```

Se aparecer `Cannot GET /`, isso pode ser normal quando o backend não
possui uma rota configurada para `/`. O importante nesse teste é que o
celular consiga alcançar o servidor.

> O backend, o banco de dados e os serviços auxiliares não são iniciados
> pelo APK. Eles devem ser executados separadamente conforme as
> instruções de desenvolvimento do projeto.

## 13. Gerar o APK

Sempre execute os comandos a partir da pasta `web-application`.

Primeiro, gere a versão de produção da interface:

``` bash
npm run build
```

Depois, gere o APK Android em modo debug:

``` bash
npx tauri android build --apk --debug --target aarch64
```

Ao finalizar, o APK será gerado dentro da pasta:

``` text
src-tauri/gen/android/app/build/outputs/apk/
```

Para localizar o arquivo exato:

**Windows --- PowerShell:**

``` powershell
Get-ChildItem ".\src-tauri\gen\android\app\build\outputs\apk" -Recurse -Filter "*.apk"
```

**macOS --- Terminal:**

``` bash
find ./src-tauri/gen/android/app/build/outputs/apk -name "*.apk"
```

O arquivo gerado no ambiente de referência foi:

``` text
src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk
```

## 14. Instalar o APK no celular

No celular Android:

1.  Ative as **Opções do desenvolvedor**.
2.  Ative a **Depuração USB**.
3.  Conecte o celular ao computador com um cabo USB que permita
    transferência de dados.
4.  Autorize a depuração USB no aparelho, caso apareça a solicitação.

Confira se o dispositivo foi reconhecido:

``` bash
adb devices -l
```

O dispositivo deve aparecer com o status `device`.

Instale o APK:

``` bash
adb install -r -t "./src-tauri/gen/android/app/build/outputs/apk/universal/debug/app-universal-debug.apk"
```

A opção `-r` reinstala o aplicativo mantendo os dados compatíveis da
instalação anterior. A opção `-t` permite a instalação de APKs de teste.

Se aparecer `no devices/emulators found`, o ADB não reconheceu o
celular. Confira a depuração USB, o cabo e o modo de conexão USB.
Depois, reinicie o ADB:

``` bash
adb kill-server
adb start-server
adb devices -l
```

No macOS, normalmente não é necessário instalar driver USB adicional
para utilizar o ADB. Se o dispositivo não aparecer, teste outro
cabo/porta USB e confirme a autorização da depuração no celular.

## 15. Checklist rápido

### Preparação do computador

-   [ ] Node.js e npm instalados.
-   [ ] Rust instalado.
-   [ ] Android Studio instalado.
-   [ ] Android SDK, Platform-Tools, Build-Tools, Command-line Tools e
    NDK instalados.
-   [ ] `JAVA_HOME`, `ANDROID_HOME` e `NDK_HOME` configurados.
-   [ ] Targets Android do Rust instalados.
-   [ ] Dependências do projeto instaladas com `npm install`.
-   [ ] Estrutura Android inicializada com `npx tauri android init`, se
    necessário.

### Preparação para testar o APK

-   [ ] IP do computador atualizado em `public/js/api-config.js`.
-   [ ] Backend e demais serviços necessários em execução.
-   [ ] Backend escutando em `0.0.0.0` na porta `3333`.
-   [ ] Celular e computador conectados à mesma rede.
-   [ ] Depuração USB autorizada e celular reconhecido pelo
    `adb devices -l`.

------------------------------------------------------------------------

## Referências oficiais

-   [Tauri v2 ---
    Prerequisites](https://v2.tauri.app/start/prerequisites/)
-   [Tauri v2 --- Desenvolvimento
    mobile](https://v2.tauri.app/develop/mobile/)
-   [Android Studio](https://developer.android.com/studio)
-   [Rust](https://www.rust-lang.org/tools/install)
-   [Node.js](https://nodejs.org/)
