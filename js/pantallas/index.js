/* Panel principal (RF14, RF16 · HU-07, HU-08). Indicadores, alertas de stock
   y últimas ventas. */
(function () {
  'use strict';

  function iniciar() {
    pintarPanel();
  }

  function pintarPanel() {
    document.getElementById('indicador-ventas-hoy').textContent = EM.moneda(EM.totalVentasHoy());
    document.getElementById('indicador-balance').textContent = EM.moneda(EM.balance());
    document.getElementById('indicador-productos').textContent = String(EM.productosActivos().length);

    var alertas = EM.alertasStock();
    document.getElementById('indicador-stock-bajo').textContent = String(alertas.length);
    document.getElementById('tarjeta-stock-bajo').classList.toggle('indicador--alerta', alertas.length > 0);

    pintarAlertas(alertas);
    pintarDesestimadas();
    pintarUltimasVentas();
  }

  function pintarAlertas(alertas) {
    var lista = document.getElementById('lista-alertas');
    UI.vaciar(lista);

    alertas.forEach(function (producto) {
      var detalle = UI.crear('span', { clase: 'lista-operaciones__detalle' });
      detalle.appendChild(UI.crear('strong', { texto: producto.nombre }));
      detalle.appendChild(document.createTextNode(
        ': quedan ' + producto.cantidad + ' unidades (mínimo ' + producto.minimo + ').'
      ));

      var boton = UI.crear('button', {
        clase: 'boton-accion',
        texto: 'Desestimar',
        attrs: { type: 'button', 'aria-label': 'Desestimar la alerta de ' + producto.nombre }
      });

      boton.addEventListener('click', function () {
        EM.desestimarAlerta(producto.id);
        UI.anunciar('Alerta de ' + producto.nombre + ' desestimada.');
        pintarPanel();
      });

      lista.appendChild(UI.crear('li', { hijos: [detalle, boton] }));
    });

    UI.mostrar(document.getElementById('sin-alertas'), alertas.length === 0);
  }

  function pintarDesestimadas() {
    var desestimadas = EM.alertasDesestimadas();
    var productos = EM.productosActivos().filter(function (producto) {
      return EM.esStockBajo(producto) && desestimadas.indexOf(producto.id) !== -1;
    });

    var lista = document.getElementById('lista-desestimadas');
    UI.vaciar(lista);

    productos.forEach(function (producto) {
      var detalle = UI.crear('span', {
        clase: 'lista-operaciones__detalle',
        texto: producto.nombre + ': quedan ' + producto.cantidad +
          ' unidades (mínimo ' + producto.minimo + ').'
      });

      var boton = UI.crear('button', {
        clase: 'boton-accion',
        texto: 'Reactivar',
        attrs: { type: 'button', 'aria-label': 'Reactivar la alerta de ' + producto.nombre }
      });

      boton.addEventListener('click', function () {
        EM.reactivarAlerta(producto.id);
        UI.anunciar('Alerta de ' + producto.nombre + ' reactivada.');
        pintarPanel();
      });

      lista.appendChild(UI.crear('li', { hijos: [detalle, boton] }));
    });

    document.getElementById('conteo-desestimadas').textContent = String(productos.length);
    UI.mostrar(document.getElementById('sin-desestimadas'), productos.length === 0);
  }

  function pintarUltimasVentas() {
    var ventas = EM.ordenarPorFechaDesc(EM.ventas()).slice(0, 5);
    var cuerpo = document.getElementById('ultimas-ventas');
    UI.vaciar(cuerpo);

    ventas.forEach(function (venta) {
      var total = UI.crear('td', {
        clase: 'celda-numero',
        texto: EM.moneda(venta.total)
      });

      cuerpo.appendChild(UI.crear('tr', {
        hijos: [
          UI.celda(EM.fechaHora(venta.fecha)),
          UI.celda((venta.items || []).map(function (item) {
            return item.nombre + ' x ' + item.cantidad;
          }).join(', ')),
          total
        ]
      }));
    });

    UI.mostrar(document.getElementById('sin-ventas'), ventas.length === 0);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
