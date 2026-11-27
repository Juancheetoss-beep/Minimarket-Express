/* Reportes (RF20 · HU-11). Indicadores del período, top 10 de productos,
   exportación CSV de ventas y resumen, e impresión del informe. */
(function () {
  'use strict';

  var mensaje;

  function iniciar() {
    mensaje = document.getElementById('mensaje');

    aplicarPeriodoPorDefecto();

    document.getElementById('form-reporte').addEventListener('submit', function (evento) {
      evento.preventDefault();
      if (validarPeriodo()) pintar();
    });

    document.getElementById('limpiar-periodo').addEventListener('click', function () {
      aplicarPeriodoPorDefecto();
      UI.limpiarMensaje(mensaje);
      pintar();
    });

    document.getElementById('exportar-ventas').addEventListener('click', exportarVentas);
    document.getElementById('exportar-resumen').addEventListener('click', exportarResumen);
    document.getElementById('imprimir').addEventListener('click', function () {
      window.print();
    });

    pintar();
  }

  /* ---------- Período ---------- */

  function aplicarPeriodoPorDefecto() {
    var rango = EM.rangoUltimosDias(30);
    document.getElementById('r-desde').value = rango.desde;
    document.getElementById('r-hasta').value = rango.hasta;
  }

  function leerPeriodo() {
    return {
      desde: document.getElementById('r-desde').value,
      hasta: document.getElementById('r-hasta').value
    };
  }

  function validarPeriodo() {
    var periodo = leerPeriodo();

    if (periodo.desde && periodo.hasta && periodo.desde > periodo.hasta) {
      UI.error(mensaje, 'La fecha «Desde» no puede ser posterior a la fecha «Hasta». Corrija el período e intente de nuevo.');
      UI.foco(mensaje);
      return false;
    }

    UI.limpiarMensaje(mensaje);
    return true;
  }

  function textoPeriodo(desde, hasta) {
    if (desde && hasta) {
      return 'Informe del ' + EM.fechaLarga(desde) + ' al ' + EM.fechaLarga(hasta) + '.';
    }
    if (desde) return 'Informe desde el ' + EM.fechaLarga(desde) + ' hasta hoy.';
    if (hasta) return 'Informe desde el inicio del historial hasta el ' + EM.fechaLarga(hasta) + '.';
    return 'Informe de todo el historial registrado en este navegador.';
  }

  /* ---------- Pintado ---------- */

  function pintar() {
    var periodo = leerPeriodo();
    var resumen = EM.resumenReporte(periodo.desde, periodo.hasta);
    var top = EM.topProductos(periodo.desde, periodo.hasta, 10);

    document.getElementById('texto-periodo').textContent = textoPeriodo(periodo.desde, periodo.hasta);

    document.getElementById('kpi-ventas').textContent = String(resumen.cantidadVentas);
    document.getElementById('kpi-total').textContent = EM.moneda(resumen.totalVentas);
    document.getElementById('kpi-ticket').textContent = EM.moneda(resumen.ticketPromedio);
    document.getElementById('kpi-unidades').textContent = String(resumen.unidades);
    document.getElementById('kpi-compras').textContent = EM.moneda(resumen.totalCompras);
    document.getElementById('kpi-balance').textContent = EM.moneda(resumen.balance);

    document.getElementById('tarjeta-kpi-balance').classList.toggle(
      'indicador--alerta', resumen.balance < 0
    );

    pintarTop(top);
  }

  function formatoPorcentaje(valor) {
    return String(EM.redondear(valor)).replace('.', ',') + ' %';
  }

  function pintarTop(top) {
    var cuerpo = document.getElementById('top-cuerpo');
    UI.vaciar(cuerpo);

    top.forEach(function (producto) {
      var barra = UI.crear('span', { clase: 'participacion__relleno' });
      barra.style.width = Math.max(0, Math.min(100, producto.participacion)) + '%';

      var pista = UI.crear('span', {
        clase: 'participacion__barra',
        attrs: { 'aria-hidden': 'true' },
        hijos: [barra]
      });

      var valor = UI.crear('span', {
        clase: 'participacion__valor',
        texto: formatoPorcentaje(producto.participacion)
      });

      cuerpo.appendChild(UI.crear('tr', {
        hijos: [
          UI.celda(producto.nombre),
          UI.celda(String(producto.unidades), 'celda-numero'),
          UI.celda(EM.moneda(producto.ingreso), 'celda-numero'),
          UI.crear('td', { hijos: [UI.crear('div', { clase: 'participacion', hijos: [pista, valor] })] })
        ]
      }));
    });

    UI.mostrar(document.getElementById('sin-reporte'), top.length === 0);
  }

  /* ---------- Exportación ---------- */

  function filasVentas(desde, hasta) {
    var filas = [['Fecha y hora', 'Artículos', 'Total']];

    EM.ordenarPorFechaDesc(EM.ventasEnRango(desde, hasta)).forEach(function (venta) {
      filas.push([
        EM.fechaHora(venta.fecha),
        (venta.items || []).map(function (item) {
          return item.nombre + ' x ' + item.cantidad;
        }).join(', '),
        Number(venta.total)
      ]);
    });

    return filas;
  }

  function exportarVentas() {
    if (!validarPeriodo()) return;

    var periodo = leerPeriodo();
    var filas = filasVentas(periodo.desde, periodo.hasta);
    UI.descargarCSV(UI.nombreArchivo('ventas'), filas);
    UI.exito(mensaje, 'Se descargó el archivo con las ventas del período.');
    UI.anunciar('Ventas del período descargadas en un archivo CSV.');
  }

  function exportarResumen() {
    if (!validarPeriodo()) return;

    var periodo = leerPeriodo();
    var resumen = EM.resumenReporte(periodo.desde, periodo.hasta);
    var top = EM.topProductos(periodo.desde, periodo.hasta, 10);

    var filas = [
      ['Informe de Express Minimarket'],
      ['Desde', periodo.desde || 'Inicio del historial'],
      ['Hasta', periodo.hasta || 'Hoy'],
      [],
      ['Indicador', 'Valor'],
      ['Ventas registradas', resumen.cantidadVentas],
      ['Total vendido', resumen.totalVentas],
      ['Ticket promedio', resumen.ticketPromedio],
      ['Unidades vendidas', resumen.unidades],
      ['Compras registradas', resumen.cantidadCompras],
      ['Total comprado', resumen.totalCompras],
      ['Balance del período', resumen.balance],
      [],
      ['Producto', 'Unidades', 'Ingreso', 'Participación (%)']
    ];

    top.forEach(function (producto) {
      filas.push([
        producto.nombre,
        producto.unidades,
        producto.ingreso,
        producto.participacion
      ]);
    });

    UI.descargarCSV(UI.nombreArchivo('reporte'), filas);
    UI.exito(mensaje, 'Se descargó el resumen del período.');
    UI.anunciar('Resumen del período descargado en un archivo CSV.');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
