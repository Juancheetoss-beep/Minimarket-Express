/* Inicio de sesión (RF18 · HU-09). Valida usuario y contraseña, conserva la
   sesión y redirige al panel principal. */
(function () {
  'use strict';

  var formulario;
  var mensaje;

  function iniciar() {
    formulario = document.getElementById('form-sesion');
    mensaje = document.getElementById('mensaje');
    if (!formulario) return;

    var actual = Sesion.actual();
    if (actual) {
      UI.aviso(mensaje,
        'Ya hay una sesión activa como ' + actual.nombre + ' (' +
        EM.datosRol(actual.rol).nombre + '). Puede continuar o iniciar otra sesión.');
    }

    formulario.addEventListener('submit', alEnviar);
  }

  function marcarInvalido(campo, invalido) {
    UI.marcarError(campo, invalido);
  }

  function alEnviar(evento) {
    evento.preventDefault();

    var campoUsuario = document.getElementById('login-usuario');
    var campoClave = document.getElementById('login-clave');

    marcarInvalido(campoUsuario, !campoUsuario.value.trim());
    marcarInvalido(campoClave, !campoClave.value);

    var resultado = Sesion.iniciar(campoUsuario.value, campoClave.value);

    if (!resultado.ok) {
      UI.error(mensaje, resultado.mensaje);
      UI.anunciar(resultado.mensaje);

      if (!campoUsuario.value.trim()) UI.foco(campoUsuario);
      else if (!campoClave.value) UI.foco(campoClave);
      else UI.foco(mensaje);
      return;
    }

    UI.exito(mensaje, resultado.mensaje + ' Redirigiendo al panel principal…');
    UI.anunciar(resultado.mensaje);

    var boton = formulario.querySelector('button[type="submit"]');
    if (boton) boton.disabled = true;

    window.setTimeout(function () {
      window.location.href = 'index.html';
    }, 900);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
