// Fixa o fuso horário dos testes em Portugal continental, em qualquer sistema operativo.
module.exports = () => {
  process.env.TZ = 'Europe/Lisbon';
};
