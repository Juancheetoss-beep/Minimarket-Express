/* Productos (RF01–RF03, RF16 · HU-01, HU-08). Alta, edición, baja lógica,
   reactivación, búsqueda y filtro por categoría. */
(function () {
  'use strict';

  var formulario;
  var mensaje;
  var botonGuardar;
  var botonCancelar;
  var editandoId = null;

  function iniciar() {
    formulario = document.getElementById('form-producto');
    mensaje = document.getElementById('mensaje');
    botonGuardar = document.getElementById('boton-guardar');
    botonCancelar = document.getElementById('boton-cancelar');

    formulario.addEventListener('submit', alGuardar);
    botonCancelar.addEventListener('click', cancelarEdicion);
    document.getElementById('buscar').addEventListener('input', pintarLista);
    document.getElementById('filtro-categoria').addEventListener('change', pintarLista);
    document.getElementById('lista-baja').addEventListener('click', alReactivar);

    pintarTodo();
  }

  /* ---------- Pintado ---------- */

  function pintarTodo() {
    pintarCategorias();
    pintarLista();
    pintarBaja();
  }

  function pintarCategorias() {
    var categorias = EM.categorias();
    var datalist = document.getElementById('lista-categorias');
    UI.vaciar(datalist);
    categorias.forEach(function (categoria) {
      datalist.appendChild(UI.crear('option', { attrs: { value: categoria } }));
    });

    var filtro = document.getElementById('filtro-categoria');
    var seleccion = filtro.value;
    UI.vaciar(filtro);
    filtro.appendChild(UI.crear('option', { attrs: { value: '' }, texto: 'Todas' }));
    categorias.forEach(function (categoria) {
      filtro.appendChild(UI.crear('option', { attrs: { value: categoria }, texto: categoria }));
    });
    if (categorias.indexOf(seleccion) !== -1) filtro.value = seleccion;
  }

  function pintarLista() {
    var texto = document.getElementById('buscar').value.trim().toLowerCase();
    var categoria = document.getElementById('filtro-categoria').value;

    var activos = EM.productosActivos().filter(function (producto) {
      return producto.nombre.toLowerCase().indexOf(texto) !== -1 &&
        (!categoria || producto.categoria === categoria);
    });

    var cuerpo = document.getElementById('cuerpo-productos');
    UI.vaciar(cuerpo);

    activos.forEach(function (producto) {
      var estado = EM.esStockBajo(producto)
        ? UI.etiquetaEstado('Stock bajo', 'alerta')
        : UI.etiquetaEstado('Stock suficiente', 'activo');

      var acciones = UI.crear('td', { clase: 'celda-acciones' });
      var editar = UI.crear('button', {
        clase: 'boton-accion',
        texto: 'Editar',
        attrs: { type: 'button', 'aria-label': 'Editar ' + producto.nombre }
      });
      editar.addEventListener('click', function () { editarProducto(producto.id); });

      var baja = UI.crear('button', {
        clase: 'boton-accion boton-accion--peligro',
        texto: 'Dar de baja',
        attrs: { type: 'button', 'aria-label': 'Dar de baja ' + producto.nombre }
      });
      baja.addEventListener('click', function () { darDeBaja(producto.id); });

      acciones.appendChild(editar);
      acciones.appendChild(baja);

      cuerpo.appendChild(UI.crear('tr', {
        hijos: [
          UI.celda(producto.nombre),
          UI.celda(EM.moneda(producto.precio), 'celda-numero'),
          UI.celda(String(producto.cantidad), 'celda-numero'),
          UI.celda(producto.categoria),
          UI.celda(String(producto.minimo), 'celda-numero'),
          UI.crear('td', { hijos: [estado] }),
          acciones
        ]
      }));
    });

    UI.mostrar(document.getElementById('sin-productos'), activos.length === 0);
  }

  function pintarBaja() {
    var dadosDeBaja = EM.productosInactivos();
    var lista = document.getElementById('lista-baja');
    UI.vaciar(lista);

    dadosDeBaja.forEach(function (producto) {
      var detalle = UI.crear('span', {
        clase: 'lista-operaciones__detalle',
        texto: producto.nombre + ' (' + producto.categoria + ')'
      });

      var boton = UI.crear('button', {
        clase: 'boton-accion',
        texto: 'Reactivar',
        attrs: { type: 'button', 'data-id': producto.id, 'aria-label': 'Reactivar ' + producto.nombre }
      });

      lista.appendChild(UI.crear('li', { hijos: [detalle, boton] }));
    });

    document.getElementById('conteo-baja').textContent = String(dadosDeBaja.length);
    UI.mostrar(document.getElementById('sin-baja'), dadosDeBaja.length === 0);
  }

  /* ---------- Formulario ---------- */

  function leerCampos() {
    return {
      nombre: document.getElementById('prod-nombre').value.trim(),
      precio: document.getElementById('prod-precio').value.trim(),
      cantidad: document.getElementById('prod-cantidad').value.trim(),
      categoria: document.getElementById('prod-categoria').value.trim(),
      minimo: document.getElementById('prod-minimo').value.trim()
    };
  }

  function marcarInvalido(campo, invalido) {
    UI.marcarError(campo, Boolean(invalido));
  }

  function limpiarInvalidos() {
    ['prod-nombre', 'prod-precio', 'prod-cantidad', 'prod-categoria', 'prod-minimo']
      .forEach(function (id) { marcarInvalido(document.getElementById(id), false); });
  }

  function validar(valores) {
    limpiarInvalidos();

    if (!valores.nombre) {
      marcarInvalido(document.getElementById('prod-nombre'), true);
      return 'El nombre del producto es obligatorio.';
    }

    if (!valores.categoria) {
      marcarInvalido(document.getElementById('prod-categoria'), true);
      return 'La categoría del producto es obligatoria.';
    }

    var precio = Number(valores.precio);
    if (valores.precio === '' || !isFinite(precio) || precio <= 0) {
      marcarInvalido(document.getElementById('prod-precio'), true);
      return 'El precio debe ser un número mayor que cero.';
    }

    var cantidad = Number(valores.cantidad);
    if (valores.cantidad === '' || !Number.isInteger(cantidad) || cantidad < 0) {
      marcarInvalido(document.getElementById('prod-cantidad'), true);
      return 'La cantidad debe ser un número entero igual o mayor que cero.';
    }

    var minimo = Number(valores.minimo === '' ? 0 : valores.minimo);
    if (!Number.isInteger(minimo) || minimo < 0) {
      marcarInvalido(document.getElementById('prod-minimo'), true);
      return 'La cantidad mínima debe ser un número entero igual o mayor que cero.';
    }

    return null;
  }

  function alGuardar(evento) {
    evento.preventDefault();
    var valores = leerCampos();
    var error = validar(valores);

    if (error) {
      UI.error(mensaje, error);
      UI.anunciar(error);
      UI.foco(mensaje);
      return;
    }

    var minimo = Number(valores.minimo === '' ? 0 : valores.minimo);
    var datos = {
      nombre: valores.nombre,
      precio: Number(valores.precio),
      cantidad: Number(valores.cantidad),
      categoria: valores.categoria,
      minimo: minimo,
      activo: true
    };

    if (editandoId) {
      datos.id = editandoId;
      EM.guardarProducto(datos);
      EM.reactivarAlerta(editandoId);
      UI.exito(mensaje, 'Producto actualizado correctamente.');
    } else {
      EM.guardarProducto(datos);
      UI.exito(mensaje, 'Producto registrado correctamente.');
    }

    UI.foco(mensaje);
    limpiarFormulario();
    pintarTodo();
  }

  function editarProducto(id) {
    var producto = EM.buscarProducto(id);
    if (!producto) return;

    editandoId = id;
    document.getElementById('prod-nombre').value = producto.nombre;
    document.getElementById('prod-precio').value = producto.precio;
    document.getElementById('prod-cantidad').value = producto.cantidad;
    document.getElementById('prod-categoria').value = producto.categoria;
    document.getElementById('prod-minimo').value = producto.minimo;

    botonGuardar.textContent = 'Guardar cambios';
    botonCancelar.hidden = false;
    UI.aviso(mensaje, 'Editando el producto «' + producto.nombre + '».');
    UI.foco(document.getElementById('prod-nombre'));
  }

  function darDeBaja(id) {
    var producto = EM.buscarProducto(id);
    if (!producto) return;

    UI.confirmar({
      titulo: 'Dar de baja el producto',
      texto: '¿Desea dar de baja «' + producto.nombre +
        '»? Dejará de aparecer en la lista activa, pero su historial de ventas se conserva.',
      confirmar: 'Dar de baja',
      cancelar: 'Cancelar'
    }).then(function (confirmado) {
      if (!confirmado) return;
      EM.cambiarEstadoProducto(id, false);
      UI.exito(mensaje, 'Producto dado de baja. Su historial de ventas se conserva.');
      pintarTodo();
      UI.foco(mensaje);
    });
  }

  function alReactivar(evento) {
    var boton = evento.target.closest('[data-id]');
    if (!boton) return;

    EM.cambiarEstadoProducto(boton.getAttribute('data-id'), true);
    UI.exito(mensaje, 'Producto reactivado correctamente.');
    pintarTodo();
    UI.foco(mensaje);
  }

  function limpiarFormulario() {
    formulario.reset();
    document.getElementById('prod-minimo').value = '0';
    editandoId = null;
    botonGuardar.textContent = 'Guardar producto';
    botonCancelar.hidden = true;
    limpiarInvalidos();
  }

  function cancelarEdicion() {
    limpiarFormulario();
    UI.aviso(mensaje, 'Edición cancelada.');
    UI.foco(mensaje);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
