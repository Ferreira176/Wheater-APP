Amostras reduzidas de respostas reais do IPMA (13 e 14 de dezembro de 2026).
Mantêm a forma exata da API (números como texto, -99 para "sem dado", horas em falta),
mas com menos entradas para os testes serem fáceis de ler.

`openmeteo-lisboa.json` é sintética (o Open-Meteo não é acessível no ambiente de
desenvolvimento): segue a forma documentada da resposta com `timeformat=unixtime`
e `timezone=auto`, com 10 dias horários e chuva no dia 16.
