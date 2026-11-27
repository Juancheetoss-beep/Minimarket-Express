/* Historial de ventas (RF07 · HU-03). Filtros por rango de fechas y producto,
   resumen del período y estado vacío. */
(function () {
  'use strict';

  var mensaje;

  function iniciar() {
    mensaje = document.getElementById('mensaje');

    document.getElementById('form-filtros').addEventListener('submit', function (evento) {
      evento.preventDefault();
      pintar();
    });

    document.getElementById('limpiar-filtros').addEventListener('click', function () {
      document.getElementById('form-filtros').reset();
      UI.limpiarMensaje(mensaje);
      pintar();
    });

    pintar();
  }

  function pintar() {
    var desde = document.getElementById('f-desde').value;
    var hasta = document.getElementById('f-hasta').value;
    var texto = document.getElementById('f-producto').value.trim().toLowerCase();

    if (desde && hasta && desde > hasta) {
      UI.error(mensaje, 'La fecha «Desde» no puede ser posterior a la fecha «Hasta». Corrija el rango e intente de nuevo.');
      UI.foco(mensaje);
      return;
    }

    var lista = EM.ordenarPorFechaDesc(EM.ventas()).filter(function (venta) {
      if (!EM.enRango(venta.fecha, desde, hasta)) return false;
      if (!texto) return true;
      return (venta.items || []).some(function (item) {
        return item.nombre.toLowerCase().indexOf(texto) !== -1;
      });
    });

    var cuerpo = document.getElementById('cuerpo-ventas');
    UI.vaciar(cuerpo);

    var total = 0;

    lista.forEach(function (venta) {
      total += Number(venta.total);
      cuerpo.appendChild(UI.crear('tr', {
        hijos: [
          UI.celda(EM.fechaHora(venta.fecha)),
          UI.celda((venta.items || []).map(function (item) {
            return item.nombre + ' x ' + item.cantidad;
          }).join(', ')),
          UI.celda(EM.moneda(venta.total), 'celda-numero')
        ]
      }));
    });

    document.getElementById('resumen').textContent =
      'Total del período: ' + EM.moneda(total) + ' — ' + lista.length + ' ' +
      EM.pluralizar(lista.length, 'venta', 'ventas') + '.';

    UI.mostrar(document.getElementById('sin-ventas'), lista.length === 0);
    UI.limpiarMensaje(mensaje);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
