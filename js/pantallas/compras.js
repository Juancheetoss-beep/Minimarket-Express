/* Compras (RF08, RF09 · HU-04). Compra a proveedores, alta de productos nuevos,
   suma de stock, carrito, filtros y listado. */
(function () {
  'use strict';

  var formulario;
  var mensaje;
  var carrito = [];

  function iniciar() {
    formulario = document.getElementById('form-compra');
    mensaje = document.getElementById('mensaje');

    document.getElementById('es-nuevo').addEventListener('change', alternarProductoNuevo);
    formulario.addEventListener('submit', agregarAlCarrito);
    document.getElementById('confirmar-compra').addEventListener('click', confirmarCompra);
    document.getElementById('form-filtros').addEventListener('submit', function (evento) {
      evento.preventDefault();
      pintarListado();
    });
    document.getElementById('limpiar-filtros').addEventListener('click', function () {
      document.getElementById('form-filtros').reset();
      pintarListado();
    });

    document.getElementById('compra-fecha').value = EM.hoyISO();

    refrescarProveedores();
    refrescarProductos();
    refrescarFiltroProveedores();
    pintarCarrito();
    pintarListado();

    if (EM.proveedores().length === 0) {
      UI.aviso(mensaje, 'No hay proveedores registrados. Cree uno en Proveedores antes de registrar una compra.');
    }
  }

  function totalCarrito() {
    return EM.redondear(carrito.reduce(function (total, item) {
      return total + item.cantidad * item.costo;
    }, 0));
  }

  /* ---------- Selectores ---------- */

  function refrescarProveedores() {
    var select = document.getElementById('compra-proveedor');
    var anterior = select.value;
    UI.vaciar(select);

    var lista = EM.proveedores();

    if (lista.length === 0) {
      select.appendChild(UI.crear('option', {
        attrs: { value: '' },
        texto: 'No hay proveedores registrados'
      }));
      return;
    }

    select.appendChild(UI.crear('option', { attrs: { value: '' }, texto: 'Seleccione un proveedor' }));

    lista.forEach(function (proveedor) {
      select.appendChild(UI.crear('option', {
        attrs: { value: proveedor.id },
        texto: proveedor.nombre
      }));
    });

    if (lista.some(function (proveedor) { return proveedor.id === anterior; })) {
      select.value = anterior;
    }
  }

  function refrescarProductos() {
    var select = document.getElementById('item-producto');
    var anterior = select.value;
    UI.vaciar(select);

    var activos = EM.productosActivos();
    if (activos.length === 0) {
      select.appendChild(UI.crear('option', {
        attrs: { value: '' },
        texto: 'No hay productos registrados'
      }));
      return;
    }

    activos.forEach(function (producto) {
      select.appendChild(UI.crear('option', {
        attrs: { value: producto.id },
        texto: producto.nombre + ' — stock actual ' + producto.cantidad
      }));
    });

    if (activos.some(function (producto) { return producto.id === anterior; })) {
      select.value = anterior;
    }
  }

  function refrescarFiltroProveedores() {
    var select = document.getElementById('l-proveedor');
    var anterior = select.value;
    UI.vaciar(select);
    select.appendChild(UI.crear('option', { attrs: { value: '' }, texto: 'Todos' }));

    EM.proveedores().forEach(function (proveedor) {
      select.appendChild(UI.crear('option', {
        attrs: { value: proveedor.id },
        texto: proveedor.nombre
      }));
    });

    if (EM.proveedores().some(function (proveedor) { return proveedor.id === anterior; })) {
      select.value = anterior;
    }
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
          UI.celda(EM.moneda(item.costo), 'celda-numero'),
          UI.celda(EM.moneda(item.cantidad * item.costo), 'celda-numero'),
          accion
        ]
      }));
    });

    UI.mostrar(document.getElementById('carrito-vacio'), carrito.length === 0);
    document.getElementById('total-compra').textContent = EM.moneda(totalCarrito());
    document.getElementById('confirmar-compra').disabled = carrito.length === 0;
  }

  /* ---------- Listado ---------- */

  function pintarListado() {
    var desde = document.getElementById('l-desde').value;
    var hasta = document.getElementById('l-hasta').value;
    var proveedorId = document.getElementById('l-proveedor').value;

    var lista = EM.ordenarPorFechaDesc(EM.compras()).filter(function (compra) {
      if (!EM.enRango(compra.fecha, desde, hasta)) return false;
      if (proveedorId && compra.proveedorId !== proveedorId) return false;
      return true;
    });

    var cuerpo = document.getElementById('cuerpo-compras');
    UI.vaciar(cuerpo);

    lista.forEach(function (compra) {
      cuerpo.appendChild(UI.crear('tr', {
        hijos: [
          UI.celda(EM.fechaCorta(compra.fecha)),
          UI.celda(compra.proveedorNombre),
          UI.celda((compra.items || []).map(function (item) {
            return item.nombre + ' x ' + item.cantidad;
          }).join(', ')),
          UI.celda(EM.moneda(compra.total), 'celda-numero')
        ]
      }));
    });

    UI.mostrar(document.getElementById('sin-compras'), lista.length === 0);
  }

  /* ---------- Formulario ---------- */

  function alternarProductoNuevo() {
    var esNuevo = document.getElementById('es-nuevo').checked;
    UI.mostrar(document.getElementById('campo-producto'), !esNuevo);
    UI.mostrar(document.getElementById('campo-nuevo'), esNuevo);
  }

  function agregarAlCarrito(evento) {
    evento.preventDefault();

    var esNuevo = document.getElementById('es-nuevo').checked;
    var campoCantidad = document.getElementById('item-cantidad');
    var cantidad = Number(campoCantidad.value);

    if (!Number.isInteger(cantidad) || cantidad < 1) {
      UI.marcarError(campoCantidad, true);
      UI.error(mensaje, 'La cantidad debe ser un número entero mayor que cero.');
      UI.foco(campoCantidad);
      return;
    }
    UI.marcarError(campoCantidad, false);

    var campoCosto = document.getElementById('item-costo');
    var costo = Number(campoCosto.value);
    if (campoCosto.value === '' || !isFinite(costo) || costo <= 0) {
      UI.marcarError(campoCosto, true);
      UI.error(mensaje, 'El costo unitario debe ser un número mayor que cero.');
      UI.foco(campoCosto);
      return;
    }
    UI.marcarError(campoCosto, false);

    if (esNuevo) {
      var campoNombre = document.getElementById('item-nombre');
      var nombre = campoNombre.value.trim();

      if (!nombre) {
        UI.marcarError(campoNombre, true);
        UI.error(mensaje, 'Indique el nombre del producto nuevo.');
        UI.foco(campoNombre);
        return;
      }
      UI.marcarError(campoNombre, false);

      var existenteNuevo = carrito.find(function (item) {
        return !item.productoId && item.nombre.toLowerCase() === nombre.toLowerCase();
      });

      if (existenteNuevo) {
        existenteNuevo.cantidad += cantidad;
      } else {
        carrito.push({ productoId: null, nombre: nombre, cantidad: cantidad, costo: costo });
      }
      campoNombre.value = '';
    } else {
      var id = document.getElementById('item-producto').value;
      var producto = EM.buscarProducto(id);

      if (!producto) {
        UI.error(mensaje, 'Seleccione un producto existente o marque «Producto nuevo».');
        return;
      }

      var existente = carrito.find(function (item) { return item.productoId === id; });
      if (existente) {
        existente.cantidad += cantidad;
      } else {
        carrito.push({
          productoId: id,
          nombre: producto.nombre,
          cantidad: cantidad,
          costo: costo
        });
      }
    }

    UI.exito(mensaje, 'Artículo agregado al carrito de la compra.');
    campoCantidad.value = '1';
    campoCosto.value = '';
    pintarCarrito();
  }

  function confirmarCompra() {
    if (carrito.length === 0) {
      UI.error(mensaje, 'Agregue al menos un artículo antes de confirmar la compra.');
      return;
    }

    var proveedorId = document.getElementById('compra-proveedor').value;
    var proveedor = EM.buscarProveedor(proveedorId);

    if (!proveedor) {
      UI.error(mensaje, 'Debe seleccionar el proveedor de la compra. Regístrelo en Proveedores si aún no existe.');
      return;
    }

    var fecha = document.getElementById('compra-fecha').value;
    if (!fecha) {
      UI.error(mensaje, 'Debe indicar la fecha de la compra.');
      return;
    }

    var productos = EM.productos();
    var detalles = [];
    var creados = 0;
    var error = null;

    carrito.forEach(function (item) {
      if (item.productoId) {
        var producto = productos.find(function (p) { return p.id === item.productoId; });
        if (!producto) {
          error = 'El producto «' + item.nombre + '» ya no existe.';
          return;
        }
        producto.cantidad = Number(producto.cantidad) + item.cantidad;
        EM.reactivarAlerta(producto.id);
        detalles.push({
          productoId: producto.id,
          nombre: producto.nombre,
          cantidad: item.cantidad,
          costo: item.costo
        });
      } else {
        var nuevo = {
          id: EM.nuevoId(),
          nombre: item.nombre,
          precio: Number(item.costo),
          cantidad: item.cantidad,
          categoria: 'General',
          minimo: 0,
          activo: true
        };
        productos.push(nuevo);
        creados += 1;
        detalles.push({
          productoId: nuevo.id,
          nombre: nuevo.nombre,
          cantidad: item.cantidad,
          costo: item.costo
        });
      }
    });

    if (error) {
      UI.error(mensaje, error);
      return;
    }

    EM.guardarProductos(productos);

    var compra = {
      id: EM.nuevoId(),
      fecha: fecha,
      proveedorId: proveedor.id,
      proveedorNombre: proveedor.nombre,
      items: detalles,
      total: totalCarrito()
    };

    var compras = EM.compras();
    compras.unshift(compra);
    EM.guardarCompras(compras);

    carrito = [];
    pintarCarrito();
    refrescarProductos();
    pintarListado();

    var texto = 'Compra registrada correctamente. El inventario fue actualizado.';
    if (creados > 0) {
      texto += ' Se ' + EM.pluralizar(creados, 'creó', 'crearon') + ' ' + creados + ' ' +
        EM.pluralizar(creados, 'producto nuevo', 'productos nuevos') +
        ' con el costo como precio de venta; puede editarlo en Productos.';
    }

    UI.exito(mensaje, texto);
    UI.anunciar('Compra registrada por ' + EM.moneda(compra.total) + '.');
    UI.foco(mensaje);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
