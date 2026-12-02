/* Todos os números da apresentação.
   Fonte: 02_planilha/Tema6_Portabilidade_Amortizacao.xlsx (conferidos com openpyxl, data_only=True)
   e 03_python/validacao_python.py. Não editar sem conferir na planilha. */
window.TEMA6 = {
  saldo: 600000,
  idade: 60,
  n: 240,
  iAnual: 0.05,
  iMensal: 0.00407412378364835,       // (1,05)^(1/12) − 1
  iOrigem: 0.036,

  price: { pmt: 3923.01879522084 },
  sac:   { amort: 2500, primeira: 4944.47427018901, ultima: 2510.18530945912, queda: 10.19 },
  amer:  { juros: 2444.47427018901, ultima: 602444.474270189 },

  // Prestação no 1º mês de cada ano (idade 60 a 79) – SAC
  sacAnual: [4944.47, 4822.25, 4700.03, 4577.80, 4455.58, 4333.36, 4211.13, 4088.91, 3966.68, 3844.46,
             3722.24, 3600.01, 3477.79, 3355.57, 3233.34, 3111.12, 2988.89, 2866.67, 2744.45, 2622.22],
  cruzamento: { mes: 102, idade: 68.5 },

  totais:   { price: 941524.51, sac: 894559.15, amer: 1186673.82 },
  duration: { price: 8.44, sac: 7.45, amer: 12.80 },
  durMod:   { price: 8.04, sac: 7.09, amer: 12.19 },
  saldo70:  { price: 371767, sac: 300000, amer: 600000 },
  vpRenda:  { price: 564324, sac: 569839, amer: 531828 },
  vpLegado: { price: 35676,  sac: 30161,  amer: 68172 },

  port: {
    origemPrice: 3492.70, destinoPrice: 3923.02, ganhoMes: 430.32, ganhoPct: 12.3,
    origemSac: 4270.97, destinoSac: 4944.47, ganhoSacPct: 15.8,
    origemAmer: 1770.97, destinoAmer: 2444.47, ganhoAmerPct: 38.0,
    ganho20: 103276, vpGanho: 65814, equilibrio: 10.97, limite: 10
  },

  // VP do passivo da seguradora por taxa real de mercado (aba Sensibilidade)
  sens: {
    3: { price: 709954, sac: 696207, amer: 774585, dp: 18.3, ds: 16.0, da: 29.1 },
    4: { price: 651428, sac: 645198, amer: 679744, dp: 8.6,  ds: 7.5,  da: 13.3 },
    5: { price: 600000, sac: 600000, amer: 600000, dp: 0,    ds: 0,    da: 0 },
    6: { price: 554653, sac: 559813, amer: 532693, dp: -7.6, ds: -6.7, da: -11.2 },
    7: { price: 514532, sac: 523961, amer: 475661, dp: -14.2, ds: -12.7, da: -20.7 }
  },

  // Probabilidade de estar viva partindo dos 60 (BR-EMS sb 2021 F)
  sobrev: [[70, 93.9], [75, 88.2], [80, 79.7], [85, 67.5], [90, 51.3], [95, 32.3], [100, 14.5]],
  expVida: 28.9,
  vitalicia: 3405.32, vitalicia09: 3350.52, vitalicia11: 3458.13,

  priceCarencia: 4325.13,

  // Aba Comparativo – variantes com carência de 24 meses
  variantes: [
    { nome: 'Price c/ carência e juros capitalizados', prest: 4325.13, mes1: 0,       prazo: 264, total: 1038031, dur: 10.44 },
    { nome: 'Price c/ carência e juros pagos',          prest: 3923.02, mes1: 2444.47, prazo: 264, total: 1000192, dur: 9.57 },
    { nome: 'SAC c/ carência e juros pagos',            prest: 4944.47, mes1: 2444.47, prazo: 264, total: 953227,  dur: 8.67 },
    { nome: 'SAC c/ carência e juros capitalizados',    prest: 5451.28, mes1: 0,       prazo: 264, total: 986251,  dur: 9.45 },
    { nome: 'Americano c/ juros capitalizados',         prest: 1591978.62, mes1: 0,    prazo: 240, total: 1591979, dur: 20.00 }
  ]
};
