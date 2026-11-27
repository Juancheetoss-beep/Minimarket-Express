/* Proveedores (RF10, RF11 · HU-05). Alta, edición, eliminación con confirmación,
   búsqueda por nombre y protección de compras asociadas. */
(function () {
  'use strict';

  var formulario;
  var mensaje;
  var botonGuardar;
  var botonCancelar;
  var editandoId = null;

  function iniciar() {
    formulario = document.getElementById('form-proveedor');
    mensaje = document.getElementById('mensaje');
    botonGuardar = document.getElementById('boton-guardar');
    botonCancelar = document.getElementById('boton-cancelar');

    formulario.addEventListener('submit', alGuardar);
    botonCancelar.addEventListener('click', cancelarEdicion);
    document.getElementById('buscar').addEventListener('input', pintarLista);

    pintarLista();
  }

  function textoProductos(proveedor) {
    return proveedor.productosTexto || proveedor.productos || '';
  }

  function pintarLista() {
    var texto = document.getElementById('buscar').value.trim().toLowerCase();

    var proveedores = EM.proveedores().filter(function (proveedor) {
      return proveedor.nombre.toLowerCase().indexOf(texto) !== -1;
    });

    var cuerpo = document.getElementById('cuerpo-proveedores');
    UI.vaciar(cuerpo);

    proveedores.forEach(function (proveedor) {
      var acciones = UI.crear('td', { clase: 'celda-acciones' });

      var editar = UI.crear('button', {
        clase: 'boton-accion',
        texto: 'Editar',
        attrs: { type: 'button', 'aria-label': 'Editar ' + proveedor.nombre }
      });
      editar.addEventListener('click', function () { editarProveedor(proveedor.id); });

      var eliminar = UI.crear('button', {
        clase: 'boton-accion boton-accion--peligro',
        texto: 'Eliminar',
        attrs: { type: 'button', 'aria-label': 'Eliminar ' + proveedor.nombre }
      });
      eliminar.addEventListener('click', function () { eliminarProveedor(proveedor.id); });

      acciones.appendChild(editar);
      acciones.appendChild(eliminar);

      cuerpo.appendChild(UI.crear('tr', {
        hijos: [
          UI.celda(proveedor.nombre),
          UI.celda(proveedor.contacto),
          UI.celda(textoProductos(proveedor)),
          acciones
        ]
      }));
    });

    UI.mostrar(document.getElementById('sin-proveedores'), proveedores.length === 0);
  }

  function leerCampos() {
    return {
      nombre: document.getElementById('prov-nombre').value.trim(),
      contacto: document.getElementById('prov-contacto').value.trim(),
      productosTexto: document.getElementById('prov-productos').value.trim()
    };
  }

  function marcarInvalido(campo, invalido) {
    UI.marcarError(campo, Boolean(invalido));
  }

  function limpiarInvalidos() {
    ['prov-nombre', 'prov-contacto', 'prov-productos'].forEach(function (id) {
      marcarInvalido(document.getElementById(id), false);
    });
  }

  function validar(valores) {
    limpiarInvalidos();

    if (!valores.nombre) {
      marcarInvalido(document.getElementById('prov-nombre'), true);
      return 'El nombre del proveedor es obligatorio.';
    }
    if (!valores.contacto) {
      marcarInvalido(document.getElementById('prov-contacto'), true);
      return 'El contacto (teléfono o correo) del proveedor es obligatorio.';
    }
    if (!valores.productosTexto) {
      marcarInvalido(document.getElementById('prov-productos'), true);
      return 'Indique los productos que suministra el proveedor.';
    }
    return null;
  }

  function alGuardar(evento) {
    evento.preventDefault();

    var valores = leerCampos();
    var error = validar(valores);

    if (error) {
      UI.error(mensaje, error);
      UI.foco(mensaje);
      return;
    }

    var proveedores = EM.proveedores();

    if (editandoId) {
      var proveedor = proveedores.find(function (p) { return p.id === editandoId; });
      if (!proveedor) {
        UI.error(mensaje, 'El proveedor ya no existe.');
        return;
      }
      proveedor.nombre = valores.nombre;
      proveedor.contacto = valores.contacto;
      proveedor.productosTexto = valores.productosTexto;
      UI.exito(mensaje, 'Proveedor actualizado correctamente.');
    } else {
      proveedores.push({
        id: EM.nuevoId(),
        nombre: valores.nombre,
        contacto: valores.contacto,
        productosTexto: valores.productosTexto
      });
      UI.exito(mensaje, 'Proveedor registrado correctamente.');
    }

    EM.guardarProveedores(proveedores);
    limpiarFormulario();
    pintarLista();
    UI.foco(mensaje);
  }

  function editarProveedor(id) {
    var proveedor = EM.proveedores().find(function (p) { return p.id === id; });
    if (!proveedor) return;

    editandoId = id;
    document.getElementById('prov-nombre').value = proveedor.nombre;
    document.getElementById('prov-contacto').value = proveedor.contacto;
    document.getElementById('prov-productos').value = textoProductos(proveedor);

    botonGuardar.textContent = 'Guardar cambios';
    botonCancelar.hidden = false;
    UI.aviso(mensaje, 'Editando al proveedor «' + proveedor.nombre + '».');
    UI.foco(document.getElementById('prov-nombre'));
  }

  function eliminarProveedor(id) {
    var proveedores = EM.proveedores();
    var proveedor = proveedores.find(function (p) { return p.id === id; });
    if (!proveedor) return;

    var comprasAsociadas = EM.comprasDeProveedor(id).length;
    var texto = '¿Desea eliminar al proveedor «' + proveedor.nombre + '» del directorio?';

    if (comprasAsociadas > 0) {
      texto = 'El proveedor «' + proveedor.nombre + '» tiene ' + comprasAsociadas + ' ' +
        EM.pluralizar(comprasAsociadas, 'compra registrada', 'compras registradas') +
        '. Si lo elimina, esas compras conservarán su nombre, pero ya no podrá seleccionarlo en nuevas compras.';
    }

    UI.confirmar({
      titulo: 'Eliminar proveedor',
      texto: texto,
      confirmar: 'Eliminar',
      cancelar: 'Cancelar'
    }).then(function (confirmado) {
      if (!confirmado) return;

      EM.guardarProveedores(proveedores.filter(function (p) { return p.id !== id; }));
      UI.exito(mensaje, 'Proveedor eliminado.');
      pintarLista();

      if (editandoId === id) limpiarFormulario();
      UI.foco(mensaje);
    });
  }

  function limpiarFormulario() {
    formulario.reset();
    editandoId = null;
    botonGuardar.textContent = 'Guardar proveedor';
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
