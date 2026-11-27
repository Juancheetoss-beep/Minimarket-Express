/* Perfil (RF18 · HU-09). Datos del usuario, permisos del rol, edición de nombre,
   cambio de contraseña, cierre de sesión y restablecimiento de la demostración. */
(function () {
  'use strict';

  var mensaje;

  function iniciar() {
    mensaje = document.getElementById('mensaje');

    document.getElementById('form-nombre').addEventListener('submit', guardarNombre);
    document.getElementById('form-clave').addEventListener('submit', cambiarClave);
    document.getElementById('cerrar-sesion').addEventListener('click', cerrarSesion);
    document.getElementById('restablecer-demo').addEventListener('click', restablecerDemo);

    pintar();
  }

  function pintar() {
    var usuario = Sesion.actual();
    var zonaPerfil = document.getElementById('zona-perfil');
    var zonaSinSesion = document.getElementById('zona-sin-sesion');
    var zonaDemo = document.getElementById('zona-demo');

    if (!usuario) {
      zonaPerfil.hidden = true;
      zonaSinSesion.hidden = false;
      UI.aviso(mensaje, 'No hay ninguna sesión iniciada. Inicie sesión para ver su perfil.');
      return;
    }

    zonaSinSesion.hidden = true;
    zonaPerfil.hidden = false;
    zonaDemo.hidden = !Sesion.esAdministrador();

    var rol = EM.datosRol(usuario.rol);

    document.getElementById('dato-nombre').textContent = usuario.nombre;
    document.getElementById('dato-usuario').textContent = usuario.usuario;
    document.getElementById('dato-rol').textContent = rol.nombre;
    document.getElementById('dato-descripcion').textContent = rol.descripcion;

    var lista = document.getElementById('lista-permisos');
    UI.vaciar(lista);
    rol.permisos.forEach(function (permiso) {
      lista.appendChild(UI.crear('li', { texto: permiso }));
    });

    document.getElementById('perfil-nombre').value = usuario.nombre;

    if (!mensaje.textContent) {
      UI.aviso(mensaje, 'Sesión activa como ' + usuario.nombre + '.');
    }
  }

  function guardarNombre(evento) {
    evento.preventDefault();

    var campo = document.getElementById('perfil-nombre');
    var resultado = Sesion.actualizarNombre(campo.value);

    if (!resultado.ok) {
      UI.marcarError(campo, true);
      UI.error(mensaje, resultado.mensaje);
      UI.foco(campo);
      return;
    }

    UI.marcarError(campo, false);
    UI.exito(mensaje, resultado.mensaje);
    pintar();
    UI.foco(mensaje);
  }

  function cambiarClave(evento) {
    evento.preventDefault();

    var actual = document.getElementById('clave-actual');
    var nueva = document.getElementById('clave-nueva');
    var repetir = document.getElementById('clave-repetir');

    [actual, nueva, repetir].forEach(function (campo) {
      UI.marcarError(campo, false);
    });

    if (!actual.value || !nueva.value || !repetir.value) {
      UI.error(mensaje, 'Complete los tres campos de contraseña.');
      [actual, nueva, repetir].forEach(function (campo) {
        if (!campo.value) UI.marcarError(campo, true);
      });
      UI.foco(mensaje);
      return;
    }

    var resultado = Sesion.cambiarClave(actual.value, nueva.value, repetir.value);

    if (!resultado.ok) {
      UI.error(mensaje, resultado.mensaje);
      UI.foco(mensaje);
      return;
    }

    formularioClaveReset();
    UI.exito(mensaje, resultado.mensaje);
    UI.foco(mensaje);
  }

  function formularioClaveReset() {
    document.getElementById('form-clave').reset();
    ['clave-actual', 'clave-nueva', 'clave-repetir'].forEach(function (id) {
      UI.marcarError(document.getElementById(id), false);
    });
  }

  function cerrarSesion() {
    var usuario = Sesion.actual();

    if (!usuario) {
      window.location.href = 'inicio_sesion.html';
      return;
    }

    UI.confirmar({
      titulo: 'Cerrar sesión',
      texto: '¿Desea cerrar la sesión de ' + usuario.nombre + '?',
      confirmar: 'Cerrar sesión',
      cancelar: 'Cancelar'
    }).then(function (confirmado) {
      if (!confirmado) return;
      Sesion.cerrar();
      window.location.href = 'inicio_sesion.html';
    });
  }

  function restablecerDemo() {
    UI.confirmar({
      titulo: 'Restablecer datos de demostración',
      texto: 'Se borrarán los productos, ventas, compras, proveedores, movimientos y alertas desestimadas, y se cargarán de nuevo los datos de ejemplo. Los usuarios y la sesión actual se conservan. Esta acción no se puede deshacer.',
      confirmar: 'Restablecer',
      cancelar: 'Cancelar'
    }).then(function (confirmado) {
      if (!confirmado) return;

      EM.reiniciarDemo();
      Sesion.pintarBarra();
      UI.exito(mensaje, 'Datos de demostración restablecidos correctamente.');
      UI.foco(mensaje);
      pintar();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
