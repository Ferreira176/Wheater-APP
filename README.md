<div align="center">

<img src="docs/icone.png" width="110" alt="Ícone da AlphaWeather" />

# AlphaWeather

**O tempo em Portugal, simples e bonito.**
Previsão hora a hora e para 7 dias, avisos do IPMA, widgets e um resumo todas as manhãs.

[![Descarregar APK](https://img.shields.io/badge/Descarregar-APK%20para%20Android-F0AE1E?style=for-the-badge&logo=android&logoColor=white)](https://github.com/Ferreira176/Wheater-APP/releases/latest/download/AlphaWeather.apk)

[Todas as versões](https://github.com/Ferreira176/Wheater-APP/releases) · Dados: [IPMA](https://www.ipma.pt) e [Open-Meteo](https://open-meteo.com)

<br/>

<img src="docs/ecras.png" alt="Ecrãs da AlphaWeather" />

</div>

## O que tem

- **Agora**: temperatura em tempo real das estações do IPMA, com uma ilustração 3D que muda com o tempo (sol, nuvens, chuva animada, trovoada, nevoeiro, lua com a fase real).
- **Slider das horas**: arrasta e o ecrã inteiro mostra a previsão dessa hora. Na vista da semana, toca num dia para o ver em grande.
- **Páginas de detalhe**: temperatura, chuva (probabilidade e mm), vento e rajadas, sol e UV, céu (nuvens, visibilidade, pressão, lua), humidade e avisos.
- **Frases do dia**: "Leva guarda-chuva, vai chover a partir das 15h", "Amanhã arrefece 5 graus"…
- **Lugares**: localização do telemóvel (GPS) e todos os concelhos do país, com vários lugares guardados.
- **Avisos meteorológicos** do IPMA para o teu distrito.
- **Resumo da manhã**: uma notificação à hora que escolheres, com o tempo do dia.
- **Temas**: 13 temas claros e escuros, ou automático.

## Widgets

<img src="docs/widgets.png" alt="Widgets: Agora, Próximas horas e Próximos dias" />

Três widgets para o ecrã inicial do Android: **Agora** (2×2), **Próximas horas** (4×2) e **Próximos dias** (4×2).
Seguem o lugar e o tema da app e atualizam-se sozinhos.

## Instalar no Android

1. No telemóvel, abre o link **[Descarregar APK](https://github.com/Ferreira176/Wheater-APP/releases/latest/download/AlphaWeather.apk)**.
2. Abre o ficheiro descarregado. O Android pede para autorizar a instalação a partir do browser: aceita.
3. Abre a AlphaWeather e permite a localização e as notificações.
4. Para os widgets: toque longo no ecrã inicial → **Widgets** → **AlphaWeather**.

Para atualizar, instala o APK novo por cima. Os lugares e as definições mantêm-se.

## Para quem desenvolve

App em React Native com Expo (SDK 58), Expo Router e TypeScript.

### Correr no telemóvel (Expo Go)

1. Instala o [Node.js](https://nodejs.org/) (versão 20 ou mais recente) e a app **Expo Go** no telemóvel.
2. No terminal, dentro desta pasta:

   ```bash
   npm install
   npx expo start
   ```

3. Lê o código QR com a câmara (iPhone) ou com a Expo Go (Android).

### Gerar o APK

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


### Comandos úteis

| Comando | O que faz |
| --- | --- |
| `npx expo start` | Arranca o servidor de desenvolvimento |
| `npm test` | Corre os testes |
| `npm run lint` | Verifica o estilo do código |
| `npm run typecheck` | Verifica os tipos TypeScript |

### Publicar uma versão

1. Aumenta `version` e `android.versionCode` no `app.json`.
2. Gera o APK: `eas.cmd build -p android --profile preview`.
3. Em **Releases → Draft a new release**, cria uma tag (ex.: `v1.2.1`) e anexa o APK com o nome **`AlphaWeather.apk`**
   (é esse nome que o botão de download do README procura).

## Créditos

- Previsão, observações e avisos: [IPMA](https://api.ipma.pt) (dados abertos).
- Nuvens, pressão, UV e mm de chuva: [Open-Meteo](https://open-meteo.com) (CC BY 4.0).
