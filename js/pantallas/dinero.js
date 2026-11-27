/* Dinero (RF12, RF13 · HU-06). Alta de ingresos y egresos, balance del período
   y detalle de movimientos. */
(function () {
  'use strict';

  var formulario;
  var mensaje;

  function iniciar() {
    formulario = document.getElementById('form-movimiento');
    mensaje = document.getElementById('mensaje');

    formulario.addEventListener('submit', alGuardar);
    document.getElementById('form-balance').addEventListener('submit', function (evento) {
      evento.preventDefault();
      if (validarPeriodo()) pintarTodo();
    });
    document.getElementById('limpiar-periodo').addEventListener('click', function () {
      document.getElementById('b-desde').value = '';
      document.getElementById('b-hasta').value = '';
      UI.limpiarMensaje(mensaje);
      pintarTodo();
    });

    document.getElementById('m-fecha').value = EM.hoyISO();
    pintarTodo();
  }

  function movimientosFiltrados() {
    var desde = document.getElementById('b-desde').value;
    var hasta = document.getElementById('b-hasta').value;

    return EM.ordenarPorFechaDesc(EM.movimientos()).filter(function (movimiento) {
      return EM.enRango(movimiento.fecha, desde, hasta);
    });
  }

  function validarPeriodo() {
    var desde = document.getElementById('b-desde').value;
    var hasta = document.getElementById('b-hasta').value;

    if (desde && hasta && desde > hasta) {
      UI.error(mensaje, 'La fecha «Desde» no puede ser posterior a la fecha «Hasta». Corrija el período e intente de nuevo.');
      UI.foco(mensaje);
      return false;
    }

    UI.limpiarMensaje(mensaje);
    return true;
  }

  function pintarBalance() {
    var lista = movimientosFiltrados();
    var ingresos = 0;
    var egresos = 0;

    lista.forEach(function (movimiento) {
      if (movimiento.tipo === 'ingreso') ingresos += Number(movimiento.monto);
      else egresos += Number(movimiento.monto);
    });

    var balance = EM.redondear(ingresos - egresos);

    document.getElementById('ingresos').textContent = EM.moneda(ingresos);
    document.getElementById('egresos').textContent = EM.moneda(egresos);
    document.getElementById('balance').textContent = EM.moneda(balance);
    document.getElementById('item-balance').classList.toggle('resumen-datos__item--negativo', balance < 0);

    document.getElementById('resumen').textContent =
      'Período consultado: ' + lista.length + ' ' +
      EM.pluralizar(lista.length, 'movimiento', 'movimientos') + '.';
  }

  function pintarDetalle() {
    var lista = movimientosFiltrados();
    var cuerpo = document.getElementById('cuerpo-movimientos');
    UI.vaciar(cuerpo);

    lista.forEach(function (movimiento) {
      cuerpo.appendChild(UI.crear('tr', {
        hijos: [
          UI.celda(EM.fechaCorta(movimiento.fecha)),
          UI.celda(movimiento.concepto),
          UI.celda(movimiento.tipo === 'ingreso' ? 'Ingreso' : 'Egreso'),
          UI.celda(EM.moneda(movimiento.monto), 'celda-numero')
        ]
      }));
    });

    UI.mostrar(document.getElementById('sin-movimientos'), lista.length === 0);
  }

  function pintarTodo() {
    pintarBalance();
    pintarDetalle();
  }

  function alGuardar(evento) {
    evento.preventDefault();

    var campoConcepto = document.getElementById('m-concepto');
    var concepto = campoConcepto.value.trim();

    if (!concepto) {
      UI.marcarError(campoConcepto, true);
      UI.error(mensaje, 'El concepto del movimiento es obligatorio.');
      UI.foco(campoConcepto);
      return;
    }
    UI.marcarError(campoConcepto, false);

    var campoMonto = document.getElementById('m-monto');
    if (campoMonto.value === '') {
      UI.marcarError(campoMonto, true);
      UI.error(mensaje, 'Ingrese un monto mayor que cero.');
      UI.foco(campoMonto);
      return;
    }

    var monto = Number(campoMonto.value);
    if (!isFinite(monto)) {
      UI.marcarError(campoMonto, true);
      UI.error(mensaje, 'El monto debe ser un número válido.');
      UI.foco(campoMonto);
      return;
    }

    if (monto <= 0) {
      UI.marcarError(campoMonto, true);
      UI.error(mensaje, 'No se aceptan montos negativos ni iguales a cero: ingrese un monto mayor que cero.');
      UI.foco(campoMonto);
      return;
    }
    UI.marcarError(campoMonto, false);

    var campoFecha = document.getElementById('m-fecha');
    if (!campoFecha.value) {
      UI.marcarError(campoFecha, true);
      UI.error(mensaje, 'Debe indicar la fecha del movimiento.');
      UI.foco(campoFecha);
      return;
    }
    UI.marcarError(campoFecha, false);

    var movimientos = EM.movimientos();
    movimientos.push({
      id: EM.nuevoId(),
      fecha: campoFecha.value,
      concepto: concepto,
      monto: EM.redondear(monto),
      tipo: document.getElementById('m-tipo').value
    });
    EM.guardarMovimientos(movimientos);

    formulario.reset();
    campoFecha.value = EM.hoyISO();
    UI.exito(mensaje, 'Movimiento registrado correctamente.');
    UI.foco(mensaje);
    pintarTodo();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
