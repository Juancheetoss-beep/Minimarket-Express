/* ============================================================
   Express Minimarket — sesion.js
   Sesión de usuario (RF18), barra de usuario (C19) y permisos.
   Modo prototipo: no bloquea la navegación; la información de
   sesión y rol se muestra en la interfaz.
   Depende de datos.js (EM) y ui.js (UI).
   ============================================================ */

var Sesion = (function () {
  'use strict';

  function actual() {
    return EM.usuarioActual();
  }

  function estaIniciada() {
    return Boolean(actual());
  }

  function esAdministrador() {
    var usuario = actual();
    return Boolean(usuario) && usuario.rol === 'administrador';
  }

  function permisoAdministrador() {
    return esAdministrador();
  }

  function datosRol() {
    var usuario = actual();
    return usuario ? EM.datosRol(usuario.rol) : null;
  }

  function nombre() {
    var usuario = actual();
    return usuario ? usuario.nombre : 'Invitado';
  }

  function saludo() {
    var usuario = actual();
    if (!usuario) return 'Bienvenido a Express Minimarket';
    return 'Hola, ' + usuario.nombre + ' · ' + EM.datosRol(usuario.rol).nombre;
  }

  function pintarBarra() {
    var contenedor = document.getElementById('barra-usuario');
    if (!contenedor) return;

    var usuario = actual();
    UI.vaciar(contenedor);

    contenedor.appendChild(UI.crear('span', {
      clase: 'barra-usuario__nombre',
      texto: usuario ? usuario.nombre : 'Invitado'
    }));

    contenedor.appendChild(UI.crear('span', {
      clase: 'barra-usuario__rol',
      texto: usuario ? EM.datosRol(usuario.rol).nombre : 'Sin sesión iniciada'
    }));

    contenedor.appendChild(UI.crear('a', {
      clase: 'barra-usuario__enlace',
      texto: usuario ? 'Mi perfil' : 'Iniciar sesión',
      attrs: { href: usuario ? 'perfil.html' : 'inicio_sesion.html' }
    }));
  }

  function iniciar(nombreUsuario, clave) {
    var usuarioEscrito = String(nombreUsuario || '').trim();
    var claveEscrita = String(clave || '');

    if (!usuarioEscrito && !claveEscrita) {
      return { ok: false, mensaje: 'Ingrese su usuario y su contraseña.' };
    }
    if (!usuarioEscrito) {
      return { ok: false, mensaje: 'Ingrese el nombre de usuario.' };
    }
    if (!claveEscrita) {
      return { ok: false, mensaje: 'Ingrese la contraseña.' };
    }

    var encontrado = EM.buscarUsuario(usuarioEscrito, claveEscrita);
    if (!encontrado) {
      var existente = EM.usuarioPorNombre(usuarioEscrito);
      if (existente && existente.activo === false) {
        return { ok: false, mensaje: 'Esta cuenta está desactivada. Contacte a la persona administradora.' };
      }
      return { ok: false, mensaje: 'Usuario o contraseña incorrectos. Verifique los datos e intente de nuevo.' };
    }

    EM.iniciarSesion(encontrado.id);
    pintarBarra();
    return {
      ok: true,
      usuario: encontrado,
      mensaje: 'Sesión iniciada. Le damos la bienvenida, ' + encontrado.nombre + '.'
    };
  }

  function cerrar() {
    EM.cerrarSesion();
    pintarBarra();
    return true;
  }

  function actualizarNombre(nuevoNombre) {
    var usuario = actual();
    var nombreLimpio = String(nuevoNombre || '').trim();

    if (!usuario) {
      return { ok: false, mensaje: 'Debe iniciar sesión para actualizar sus datos.' };
    }
    if (!nombreLimpio) {
      return { ok: false, mensaje: 'El nombre no puede quedar vacío.' };
    }
    if (nombreLimpio.length > 60) {
      return { ok: false, mensaje: 'El nombre no puede superar los 60 caracteres.' };
    }

    var lista = EM.usuarios();
    var registro = lista.find(function (u) { return u.id === usuario.id; });
    registro.nombre = nombreLimpio;
    EM.guardarUsuarios(lista);
    pintarBarra();
    return { ok: true, mensaje: 'Nombre actualizado correctamente.', usuario: registro };
  }

  function cambiarClave(claveActual, claveNueva, claveRepetida) {
    var usuario = actual();

    if (!usuario) {
      return { ok: false, mensaje: 'Debe iniciar sesión para cambiar la contraseña.' };
    }
    if (!claveActual) {
      return { ok: false, mensaje: 'Ingrese su contraseña actual.' };
    }
    if (usuario.clave !== String(claveActual)) {
      return { ok: false, mensaje: 'La contraseña actual no es correcta.' };
    }
    if (!claveNueva || String(claveNueva).length < 6) {
      return { ok: false, mensaje: 'La nueva contraseña debe tener al menos 6 caracteres.' };
    }
    if (String(claveNueva) !== String(claveRepetida)) {
      return { ok: false, mensaje: 'La nueva contraseña y su repetición no coinciden.' };
    }

    var lista = EM.usuarios();
    var registro = lista.find(function (u) { return u.id === usuario.id; });
    registro.clave = String(claveNueva);
    EM.guardarUsuarios(lista);
    return { ok: true, mensaje: 'Contraseña actualizada correctamente.' };
  }

  function iniciarUI() {
    pintarBarra();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciarUI);
  } else {
    iniciarUI();
  }

  return {
    actual: actual,
    estaIniciada: estaIniciada,
    esAdministrador: esAdministrador,
    permisoAdministrador: permisoAdministrador,
    datosRol: datosRol,
    nombre: nombre,
    saludo: saludo,
    pintarBarra: pintarBarra,
    iniciar: iniciar,
    cerrar: cerrar,
    actualizarNombre: actualizarNombre,
    cambiarClave: cambiarClave
  };
})();
