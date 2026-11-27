/* Inicio rápido (RF21 · HU-12). Saludo con fecha, tres indicadores del día,
   accesos directos y últimas operaciones. */
(function () {
  'use strict';

  function iniciar() {
    pintarSaludo();
    pintarIndicadores();
    pintarUltimos();
  }

  function pintarSaludo() {
    document.getElementById('saludo-rapido').textContent = Sesion.saludo();

    var fecha = EM.fechaLarga(EM.hoyISO());
    if (fecha) fecha = fecha.charAt(0).toUpperCase() + fecha.slice(1);

    document.getElementById('saludo-fecha').textContent = fecha ? 'Hoy es ' + fecha + '.' : '';
  }

  function pintarIndicadores() {
    document.getElementById('kpi-rapido-ventas').textContent = EM.moneda(EM.totalVentasHoy());
    document.getElementById('kpi-rapido-balance').textContent = EM.moneda(EM.balance());

    var alertas = EM.alertasStock();
    document.getElementById('kpi-rapido-alertas').textContent = String(alertas.length);
    document.getElementById('tarjeta-rapido-alertas').classList.toggle('indicador--alerta', alertas.length > 0);
  }

  function pintarUltimos() {
    var operaciones = EM.ultimasOperaciones(3);
    var lista = document.getElementById('ultimos-rapidos');
    UI.vaciar(lista);

    operaciones.forEach(function (operacion) {
      var esVenta = operacion.tipo === 'venta';

      lista.appendChild(UI.crear('li', {
        hijos: [
          UI.crear('span', {
            clase: 'lista-operaciones__tipo',
            texto: (esVenta ? 'Venta' : 'Compra') + ' · ' + EM.fechaCorta(operacion.fecha)
          }),
          UI.crear('span', {
            clase: 'lista-operaciones__detalle',
            texto: operacion.detalle
          }),
          UI.crear('span', {
            clase: 'lista-operaciones__monto',
            texto: (esVenta ? '+' : '−') + ' ' + EM.moneda(operacion.monto)
          })
        ]
      }));
    });

    UI.mostrar(document.getElementById('sin-rapidos'), operaciones.length === 0);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
