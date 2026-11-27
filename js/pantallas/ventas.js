/* Ventas (RF04–RF06 · HU-02). Carrito con validación de stock, total en vivo,
   registro de la venta y descuento de inventario. */
(function () {
  'use strict';

  var formulario;
  var mensaje;
  var carrito = [];

  function iniciar() {
    formulario = document.getElementById('form-venta');
    mensaje = document.getElementById('mensaje');

    formulario.addEventListener('submit', agregarAlCarrito);
    document.getElementById('confirmar-venta').addEventListener('click', confirmarVenta);

    refrescarProductos();
    pintarCarrito();
    pintarHistorial();
  }

  function totalCarrito() {
    return EM.redondear(carrito.reduce(function (total, item) {
      return total + item.cantidad * item.precio;
    }, 0));
  }

  /* ---------- Selector de productos ---------- */

  function refrescarProductos() {
    var select = document.getElementById('venta-producto');
    var anterior = select.value;
    UI.vaciar(select);

    var disponibles = EM.productosActivos().filter(function (producto) {
      return Number(producto.cantidad) > 0;
    });

    if (disponibles.length === 0) {
      select.appendChild(UI.crear('option', {
        attrs: { value: '' },
        texto: 'No hay productos con stock disponible'
      }));
      select.disabled = true;
      document.getElementById('agregar-producto').disabled = true;
      return;
    }

    disponibles.forEach(function (producto) {
      select.appendChild(UI.crear('option', {
        attrs: { value: producto.id },
        texto: producto.nombre + ' — stock ' + producto.cantidad +
          ' — precio ' + EM.moneda(producto.precio)
      }));
    });

    if (disponibles.some(function (producto) { return producto.id === anterior; })) {
      select.value = anterior;
    }

    select.disabled = false;
    document.getElementById('agregar-producto').disabled = false;
  }

  /* ---------- Carrito ---------- */

  function pintarCarrito() {
    var cuerpo = document.getElementById('carrito');
    UI.vaciar(cuerpo);

    carrito.forEach(function (item, indice) {
      var accion = UI.crear('td', { clase: 'celda-acciones' });
      var quitar = UI.crear('button', {
        clase: 'boton-accion',
        texto: 'Quitar',
        attrs: { type: 'button', 'aria-label': 'Quitar ' + item.nombre + ' del carrito' }
      });

      quitar.addEventListener('click', function () {
        carrito.splice(indice, 1);
        pintarCarrito();
        UI.anunciar('Artículo quitado del carrito.');
      });

      accion.appendChild(quitar);

      cuerpo.appendChild(UI.crear('tr', {
        hijos: [
          UI.celda(item.nombre),
          UI.celda(String(item.cantidad), 'celda-numero'),
          UI.celda(EM.moneda(item.precio), 'celda-numero'),
          UI.celda(EM.moneda(item.cantidad * item.precio), 'celda-numero'),
          accion
        ]
      }));
    });

    var vacio = document.getElementById('carrito-vacio');
    UI.mostrar(vacio, carrito.length === 0);

    document.getElementById('total-venta').textContent = EM.moneda(totalCarrito());

    var confirmar = document.getElementById('confirmar-venta');
    confirmar.disabled = carrito.length === 0;
  }

  function pintarHistorial() {
    var ventas = EM.ordenarPorFechaDesc(EM.ventas()).slice(0, 10);
    var cuerpo = document.getElementById('historial');
    UI.vaciar(cuerpo);

    ventas.forEach(function (venta) {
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

    UI.mostrar(document.getElementById('sin-historial'), ventas.length === 0);
  }

  /* ---------- Acciones ---------- */

  function agregarAlCarrito(evento) {
    evento.preventDefault();

    var id = document.getElementById('venta-producto').value;
    var producto = EM.buscarProducto(id);

    if (!producto) {
      UI.error(mensaje, 'Seleccione un producto para agregar al carrito.');
      return;
    }

    var campoCantidad = document.getElementById('venta-cantidad');
    var cantidad = Number(campoCantidad.value);

    if (!Number.isInteger(cantidad) || cantidad < 1) {
      UI.marcarError(campoCantidad, true);
      UI.error(mensaje, 'La cantidad debe ser un número entero mayor que cero.');
      UI.foco(campoCantidad);
      return;
    }
    UI.marcarError(campoCantidad, false);

    var enCarrito = carrito.find(function (item) { return item.productoId === id; });
    var yaAgregado = enCarrito ? enCarrito.cantidad : 0;

    if (yaAgregado + cantidad > Number(producto.cantidad)) {
      UI.error(mensaje, 'No hay suficiente stock de ' + producto.nombre +
        ': quedan ' + producto.cantidad + ' unidades disponibles.');
      return;
    }

    if (enCarrito) {
      enCarrito.cantidad += cantidad;
    } else {
      carrito.push({
        productoId: id,
        nombre: producto.nombre,
        precio: Number(producto.precio),
        cantidad: cantidad
      });
    }

    UI.exito(mensaje, 'Producto agregado al carrito.');
    campoCantidad.value = '1';
    pintarCarrito();
  }

  function confirmarVenta() {
    if (carrito.length === 0) {
      UI.error(mensaje, 'Agregue al menos un producto antes de confirmar la venta.');
      return;
    }

    var productos = EM.productos();
    var error = null;

    carrito.forEach(function (item) {
      var producto = productos.find(function (p) { return p.id === item.productoId; });
      if (!producto) {
        error = 'El producto «' + item.nombre + '» ya no existe.';
      } else if (Number(producto.cantidad) < item.cantidad) {
        error = 'No hay suficiente stock de ' + producto.nombre +
          ': quedan ' + producto.cantidad + ' unidades disponibles.';
      }
    });

    if (error) {
      UI.error(mensaje, error);
      return;
    }

    carrito.forEach(function (item) {
      var producto = productos.find(function (p) { return p.id === item.productoId; });
      producto.cantidad = Number(producto.cantidad) - item.cantidad;
      EM.reactivarAlerta(producto.id);
    });
    EM.guardarProductos(productos);

    var venta = {
      id: EM.nuevoId(),
      fecha: new Date().toISOString(),
      items: carrito.map(function (item) {
        return {
          productoId: item.productoId,
          nombre: item.nombre,
          cantidad: item.cantidad,
          precio: item.precio
        };
      }),
      total: totalCarrito()
    };

    var ventas = EM.ventas();
    ventas.unshift(venta);
    EM.guardarVentas(ventas);

    carrito = [];
    pintarCarrito();
    refrescarProductos();
    pintarHistorial();

    UI.exito(mensaje, 'Venta registrada correctamente. Ya aparece en el historial de ventas.');
    UI.anunciar('Venta registrada por ' + EM.moneda(venta.total) + '.');
    UI.foco(mensaje);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
