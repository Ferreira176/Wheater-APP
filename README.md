# AlphaWeather

Previsão do tempo minimalista para Portugal, com dados abertos do [IPMA](https://api.ipma.pt/).

App em React Native com Expo, Expo Router e TypeScript.

## Correr no telemóvel

1. Instala o [Node.js](https://nodejs.org/) (versão 20 ou mais recente) e a app **Expo Go** no telemóvel.
2. No terminal, dentro desta pasta:

   ```bash
   npm install
   npx expo start
   ```

3. Lê o código QR com a câmara (iPhone) ou com a Expo Go (Android).

## Instalar a app a sério (Android) com widgets

A Expo Go serve para experimentar, mas não tem widgets. Para isso gera-se um APK
nos servidores da Expo (de graça, sem precisar do Android Studio):

1. Cria uma conta em https://expo.dev/signup.
2. No terminal, dentro da pasta do projeto:
   ```
   npm.cmd install -g eas-cli
   eas.cmd login
   eas.cmd build -p android --profile preview
   ```
   Na primeira vez pergunta se cria o projeto na Expo e a chave de assinatura: responde que sim a tudo.
3. Quando acabar (10 a 20 minutos), aparece um link e um código QR. Abre-o no telemóvel,
   descarrega o APK e instala-o (o Android pede para autorizar a instalação de fontes desconhecidas).
4. No ecrã inicial: toque longo → Widgets → AlphaWeather. Há três:
   **Agora** (2×2), **Próximas horas** (4×2) e **Próximos dias** (4×2).

Os widgets mostram o mesmo lugar e o mesmo tema da app e atualizam-se de 30 em 30 minutos
e sempre que abres a app. Com o GPS, usam o último concelho encontrado pela app.

Para uma nova versão, aumenta `android.versionCode` no `app.json` e volta a correr o `eas build`.

## Comandos úteis

| Comando | O que faz |
| --- | --- |
| `npx expo start` | Arranca o servidor de desenvolvimento |
| `npm test` | Corre os testes |
| `npm run lint` | Verifica o estilo do código |
| `npm run typecheck` | Verifica os tipos TypeScript |
