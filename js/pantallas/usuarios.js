/* Usuarios (RF19 · HU-10). Alta, edición y baja lógica de cuentas con rol,
   protección del último administrador activo y de la propia cuenta. */
(function () {
  'use strict';

  var formulario;
  var mensaje;
  var botonGuardar;
  var botonCancelar;
  var editandoId = null;

  function iniciar() {
    formulario = document.getElementById('form-usuario');
    mensaje = document.getElementById('mensaje');
    botonGuardar = document.getElementById('boton-guardar');
    botonCancelar = document.getElementById('boton-cancelar');

    if (!Sesion.actual()) {
      UI.mostrar(document.getElementById('zona-gestion'), false);
      UI.mostrar(document.getElementById('zona-sin-sesion'), true);
      return;
    }

    if (!Sesion.esAdministrador()) {
      UI.mostrar(document.getElementById('zona-gestion'), false);
      UI.mostrar(document.getElementById('zona-sin-sesion'), false);
      UI.aviso(mensaje, 'Su rol no permite administrar usuarios. Solo un administrador puede crear, editar o desactivar cuentas.');
      return;
    }

    UI.mostrar(document.getElementById('zona-gestion'), true);
    UI.mostrar(document.getElementById('zona-sin-sesion'), false);

    formulario.addEventListener('submit', alGuardar);
    botonCancelar.addEventListener('click', cancelarEdicion);
    document.getElementById('buscar-usuario').addEventListener('input', pintarLista);
    document.getElementById('usuarios-cuerpo').addEventListener('click', alAccionar);
    document.getElementById('usu-rol').addEventListener('change', pintarInfoRol);

    pintarInfoRol();
    pintarLista();
  }

  /* ---------- Lista ---------- */

  function pintarInfoRol() {
    var rol = EM.datosRol(document.getElementById('usu-rol').value);
    document.getElementById('rol-descripcion').textContent = rol.descripcion;

    var lista = document.getElementById('rol-permisos');
    UI.vaciar(lista);
    rol.permisos.forEach(function (permiso) {
      lista.appendChild(UI.crear('li', { texto: permiso }));
    });
  }

  function nombreRol(clave) {
    return EM.datosRol(clave).nombre;
  }

  function pintarLista() {
    var texto = document.getElementById('buscar-usuario').value.trim().toLowerCase();

    var lista = EM.usuarios().filter(function (usuario) {
      return !texto ||
        usuario.usuario.toLowerCase().indexOf(texto) !== -1 ||
        usuario.nombre.toLowerCase().indexOf(texto) !== -1;
    });

    var cuerpo = document.getElementById('usuarios-cuerpo');
    UI.vaciar(cuerpo);

    lista.forEach(function (usuario) {
      var estado = usuario.activo === false
        ? UI.etiquetaEstado('Inactivo', 'inactivo')
        : UI.etiquetaEstado('Activo', 'activo');

      var acciones = UI.crear('td', { clase: 'celda-acciones' });

      var editar = UI.crear('button', {
        clase: 'boton-accion',
        texto: 'Editar',
        attrs: {
          type: 'button',
          'data-accion': 'editar',
          'data-id': usuario.id,
          'aria-label': 'Editar la cuenta ' + usuario.usuario
        }
      });

      var alternar = UI.crear('button', {
        clase: 'boton-accion' + (usuario.activo === false ? '' : ' boton-accion--peligro'),
        texto: usuario.activo === false ? 'Activar' : 'Desactivar',
        attrs: {
          type: 'button',
          'data-accion': usuario.activo === false ? 'activar' : 'desactivar',
          'data-id': usuario.id,
          'aria-label': (usuario.activo === false ? 'Activar' : 'Desactivar') +
            ' la cuenta ' + usuario.usuario
        }
      });

      acciones.appendChild(editar);
      acciones.appendChild(alternar);

      cuerpo.appendChild(UI.crear('tr', {
        hijos: [
          UI.celda(usuario.usuario),
          UI.celda(usuario.nombre),
          UI.celda(nombreRol(usuario.rol)),
          UI.crear('td', { hijos: [estado] }),
          acciones
        ]
      }));
    });

    UI.mostrar(document.getElementById('sin-usuarios'), lista.length === 0);
  }

  /* ---------- Formulario ---------- */

  function leerCampos() {
    return {
      usuario: document.getElementById('usu-usuario').value.trim(),
      nombre: document.getElementById('usu-nombre').value.trim(),
      rol: document.getElementById('usu-rol').value,
      clave: document.getElementById('usu-clave').value,
      activo: document.getElementById('usu-activo').checked
    };
  }

  function marcarInvalido(id, invalido) {
    UI.marcarError(document.getElementById(id), invalido);
  }

  function limpiarInvalidos() {
    ['usu-usuario', 'usu-nombre', 'usu-rol', 'usu-clave'].forEach(function (id) {
      marcarInvalido(id, false);
    });
  }

  function validar(valores) {
    limpiarInvalidos();

    if (!valores.usuario) {
      marcarInvalido('usu-usuario', true);
      return 'El nombre de usuario es obligatorio.';
    }

    if (!/^[a-zA-Z0-9._-]+$/.test(valores.usuario)) {
      marcarInvalido('usu-usuario', true);
      return 'El usuario solo puede contener letras, números, puntos, guiones y guiones bajos.';
    }

    if (EM.existeUsuario(valores.usuario, editandoId)) {
      marcarInvalido('usu-usuario', true);
      return 'Ya existe un usuario con ese nombre. Elija otro.';
    }

    if (!valores.nombre) {
      marcarInvalido('usu-nombre', true);
      return 'El nombre completo es obligatorio.';
    }

    if (!editandoId || valores.clave) {
      if (!valores.clave) {
        marcarInvalido('usu-clave', true);
        return 'La contraseña es obligatoria para un usuario nuevo.';
      }
      if (valores.clave.length < 6) {
        marcarInvalido('usu-clave', true);
        return 'La contraseña debe tener al menos 6 caracteres.';
      }
    }

    if (editandoId) {
      var actual = EM.usuarioPorId(editandoId);
      var eraAdminActivo = actual && actual.activo !== false && actual.rol === 'administrador';
      var dejaraDeSerAdmin = valores.rol !== 'administrador' || !valores.activo;

      if (eraAdminActivo && dejaraDeSerAdmin && EM.esUltimoAdministrador(editandoId)) {
        return 'Debe existir al menos un administrador activo. Asigne el rol a otra cuenta antes de cambiar esta.';
      }

      var sesionActual = Sesion.actual();
      if (sesionActual && sesionActual.id === editandoId && !valores.activo) {
        return 'No puede desactivar su propia cuenta mientras tiene la sesión iniciada.';
      }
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

    var usuarios = EM.usuarios();

    if (editandoId) {
      var usuario = usuarios.find(function (u) { return u.id === editandoId; });
      if (!usuario) {
        UI.error(mensaje, 'El usuario ya no existe.');
        return;
      }

      usuario.usuario = valores.usuario;
      usuario.nombre = valores.nombre;
      usuario.rol = valores.rol;
      usuario.activo = valores.activo;
      if (valores.clave) usuario.clave = valores.clave;

      UI.exito(mensaje, 'Usuario actualizado correctamente.');
    } else {
      usuarios.push({
        id: EM.nuevoId(),
        usuario: valores.usuario,
        nombre: valores.nombre,
        rol: valores.rol,
        clave: valores.clave,
        activo: valores.activo
      });

      UI.exito(mensaje, 'Usuario registrado correctamente.');
    }

    EM.guardarUsuarios(usuarios);
    limpiarFormulario();
    pintarLista();
    Sesion.pintarBarra();

    if (!Sesion.esAdministrador()) {
      UI.mostrar(document.getElementById('zona-gestion'), false);
    }

    UI.foco(mensaje);
  }

  function editarUsuario(id) {
    var usuario = EM.usuarioPorId(id);
    if (!usuario) return;

    editandoId = id;
    document.getElementById('usu-usuario').value = usuario.usuario;
    document.getElementById('usu-nombre').value = usuario.nombre;
    document.getElementById('usu-rol').value = usuario.rol;
    document.getElementById('usu-clave').value = '';
    document.getElementById('usu-activo').checked = usuario.activo !== false;
    document.getElementById('ayuda-clave').textContent =
      'Déjela vacía para conservar la contraseña actual; si la cambia, debe tener al menos 6 caracteres.';

    botonGuardar.textContent = 'Guardar cambios';
    botonCancelar.hidden = false;
    pintarInfoRol();
    UI.aviso(mensaje, 'Editando la cuenta «' + usuario.usuario + '».');
    UI.foco(document.getElementById('usu-usuario'));
  }

  /* ---------- Acciones de la tabla ---------- */

  function alAccionar(evento) {
    var boton = evento.target.closest('[data-accion]');
    if (!boton) return;

    var id = boton.getAttribute('data-id');
    var accion = boton.getAttribute('data-accion');

    if (accion === 'editar') {
      editarUsuario(id);
      return;
    }

    if (accion === 'activar') {
      alternarActivo(id, true);
      return;
    }

    if (accion === 'desactivar') {
      pedirDesactivar(id);
    }
  }

  function pedirDesactivar(id) {
    var usuario = EM.usuarioPorId(id);
    if (!usuario) return;

    var sesionActual = Sesion.actual();
    if (sesionActual && sesionActual.id === id) {
      UI.error(mensaje, 'No puede desactivar su propia cuenta mientras tiene la sesión iniciada.');
      UI.foco(mensaje);
      return;
    }

    if (usuario.activo !== false && usuario.rol === 'administrador' && EM.esUltimoAdministrador(id)) {
      UI.error(mensaje, 'No puede desactivar al último administrador activo. Asigne el rol a otra cuenta primero.');
      UI.foco(mensaje);
      return;
    }

    UI.confirmar({
      titulo: 'Desactivar usuario',
      texto: '¿Desea desactivar la cuenta «' + usuario.usuario + '»? No podrá iniciar sesión hasta que vuelva a activarla. El historial de la tienda se conserva.',
      confirmar: 'Desactivar',
      cancelar: 'Cancelar'
    }).then(function (confirmado) {
      if (!confirmado) return;
      alternarActivo(id, false);
    });
  }

  function alternarActivo(id, activo) {
    var usuarios = EM.usuarios();
    var usuario = usuarios.find(function (u) { return u.id === id; });
    if (!usuario) return;

    usuario.activo = Boolean(activo);
    EM.guardarUsuarios(usuarios);

    UI.exito(mensaje, 'Usuario ' + (activo ? 'activado' : 'desactivado') + ' correctamente.');
    pintarLista();

    if (editandoId === id && !activo) limpiarFormulario();
    UI.foco(mensaje);
  }

  /* ---------- Utilidades ---------- */

  function limpiarFormulario() {
    formulario.reset();
    document.getElementById('usu-rol').value = 'vendedor';
    document.getElementById('usu-activo').checked = true;
    document.getElementById('ayuda-clave').textContent = 'Debe tener al menos 6 caracteres.';
    editandoId = null;
    botonGuardar.textContent = 'Guardar usuario';
    botonCancelar.hidden = true;
    limpiarInvalidos();
    pintarInfoRol();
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
