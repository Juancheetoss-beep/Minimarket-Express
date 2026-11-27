/* ============================================================
   Express Minimarket — ui.js
   Utilidades de interfaz compartidas: mensajes, diálogo de
   confirmación (C18), menú móvil (C16), navegación activa,
   construcción de tablas y descarga de CSV.
   Depende de datos.js (EM).
   ============================================================ */

var UI = (function () {
  'use strict';

  /* ---------- Selección y creación de elementos ---------- */

  function $(selector, raiz) {
    return (raiz || document).querySelector(selector);
  }

  function $$(selector, raiz) {
    return Array.prototype.slice.call((raiz || document).querySelectorAll(selector));
  }

  function crear(etiqueta, opciones) {
    var elemento = document.createElement(etiqueta);
    var op = opciones || {};

    if (op.clase) elemento.className = op.clase;
    if (op.texto !== undefined && op.texto !== null) elemento.textContent = String(op.texto);

    if (op.attrs) {
      Object.keys(op.attrs).forEach(function (nombre) {
        if (op.attrs[nombre] !== null && op.attrs[nombre] !== undefined) {
          elemento.setAttribute(nombre, op.attrs[nombre]);
        }
      });
    }

    (op.hijos || []).forEach(function (hijo) {
      if (hijo === null || hijo === undefined) return;
      elemento.appendChild(typeof hijo === 'string' ? document.createTextNode(hijo) : hijo);
    });

    return elemento;
  }

  function celda(texto, clase) {
    return crear('td', { clase: clase || '', texto: texto });
  }

  function fila(valores) {
    var tr = document.createElement('tr');
    (valores || []).forEach(function (valor) {
      if (valor && valor.nodeType) {
        tr.appendChild(valor);
      } else {
        tr.appendChild(celda(valor));
      }
    });
    return tr;
  }

  function botonAccion(texto, accion, peligro) {
    var boton = crear('button', {
      clase: 'boton-accion' + (peligro ? ' boton-accion--peligro' : ''),
      texto: texto,
      attrs: { type: 'button' }
    });
    if (accion) boton.setAttribute('data-accion', accion);
    return boton;
  }

  function etiquetaEstado(texto, tipo) {
    return crear('span', {
      clase: 'etiqueta-estado' + (tipo ? ' etiqueta-estado--' + tipo : ''),
      texto: texto
    });
  }

  function vaciar(elemento) {
    if (!elemento) return;
    while (elemento.firstChild) elemento.removeChild(elemento.firstChild);
  }

  function mostrar(elemento, visible) {
    if (!elemento) return;
    if (visible) elemento.removeAttribute('hidden');
    else elemento.setAttribute('hidden', '');
  }

  function foco(elemento) {
    if (elemento && typeof elemento.focus === 'function') elemento.focus();
  }

  /* Marca o limpia un campo con error y lo asocia al mensaje visible. */
  function marcarError(campo, invalido, idError) {
    if (!campo) return;

    var destino = idError || 'mensaje';
    var ids = (campo.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);

    if (invalido) {
      campo.setAttribute('aria-invalid', 'true');
      if (ids.indexOf(destino) === -1) ids.push(destino);
      campo.setAttribute('aria-describedby', ids.join(' '));
      return;
    }

    campo.removeAttribute('aria-invalid');
    ids = ids.filter(function (id) { return id !== destino; });
    if (ids.length) campo.setAttribute('aria-describedby', ids.join(' '));
    else campo.removeAttribute('aria-describedby');
  }

  /* ---------- Mensajes de estado (C06) ---------- */

  function mensaje(elemento, texto, tipo) {
    if (!elemento) return;
    elemento.textContent = texto || '';
    elemento.className = 'mensaje-estado' + (tipo ? ' mensaje-estado--' + tipo : '');
    if (texto) {
      elemento.removeAttribute('hidden');
      if (!elemento.hasAttribute('role')) elemento.setAttribute('role', 'alert');
    } else {
      elemento.setAttribute('hidden', '');
    }
  }

  function limpiarMensaje(elemento) {
    mensaje(elemento, '', '');
  }

  function exito(elemento, texto) { mensaje(elemento, texto, 'exito'); }
  function error(elemento, texto) { mensaje(elemento, texto, 'error'); }
  function aviso(elemento, texto) { mensaje(elemento, texto, 'aviso'); }

  /* ---------- Anuncios para lectores de pantalla ---------- */

  function regionAnuncios() {
    var region = document.getElementById('anuncio-global');
    if (!region) {
      region = crear('p', {
        clase: 'solo-lectores',
        attrs: {
          id: 'anuncio-global',
          role: 'status',
          'aria-live': 'polite',
          'aria-atomic': 'true'
        }
      });
      document.body.appendChild(region);
    }
    return region;
  }

  function anunciar(texto) {
    var region = regionAnuncios();
    region.textContent = '';
    window.setTimeout(function () {
      region.textContent = texto || '';
    }, 60);
  }

  /* ---------- Diálogo de confirmación (C18) ---------- */

  function asegurarDialogo() {
    var existente = document.getElementById('dialogo-confirmar');
    if (existente) return existente;

    var dialogo = crear('dialog', {
      clase: 'dialogo',
      attrs: {
        id: 'dialogo-confirmar',
        'aria-labelledby': 'dialogo-titulo',
        'aria-describedby': 'dialogo-texto'
      }
    });

    dialogo.innerHTML =
      '<h2 id="dialogo-titulo" data-dialogo-titulo>Confirmar acción</h2>' +
      '<p id="dialogo-texto" data-dialogo-texto></p>' +
      '<div class="dialogo__acciones">' +
      '  <button type="button" class="boton boton--secundario" data-accion="cancelar">Cancelar</button>' +
      '  <button type="button" class="boton boton--peligro" data-accion="confirmar">Confirmar</button>' +
      '</div>';

    document.body.appendChild(dialogo);
    return dialogo;
  }

  function confirmar(opciones) {
    var op = opciones || {};

    return new Promise(function (resolver) {
      var dialogo = asegurarDialogo();

      if (typeof dialogo.showModal !== 'function') {
        resolver(window.confirm((op.titulo || 'Confirmar acción') + '\n\n' + (op.texto || '')));
        return;
      }

      var titulo = dialogo.querySelector('[data-dialogo-titulo]');
      var texto = dialogo.querySelector('[data-dialogo-texto]');
      var botonConfirmar = dialogo.querySelector('[data-accion="confirmar"]');
      var botonCancelar = dialogo.querySelector('[data-accion="cancelar"]');
      var origen = document.activeElement;
      var resuelto = false;

      titulo.textContent = op.titulo || 'Confirmar acción';
      texto.textContent = op.texto || '¿Desea continuar con esta acción?';
      botonConfirmar.textContent = op.confirmar || 'Confirmar';
      botonCancelar.textContent = op.cancelar || 'Cancelar';

      function terminar(valor) {
        if (resuelto) return;
        resuelto = true;
        dialogo.removeEventListener('click', alClic);
        dialogo.removeEventListener('close', alCerrar);
        if (dialogo.open) dialogo.close();
        if (origen && origen.isConnected && typeof origen.focus === 'function') origen.focus();
        resolver(valor);
      }

      function alClic(evento) {
        var boton = evento.target.closest('[data-accion]');
        if (!boton || !dialogo.contains(boton)) return;
        terminar(boton.getAttribute('data-accion') === 'confirmar');
      }

      function alCerrar() {
        terminar(false);
      }

      dialogo.addEventListener('click', alClic);
      dialogo.addEventListener('close', alCerrar);
      dialogo.showModal();
      foco(botonCancelar);
    });
  }

  /* ---------- Menú principal (C02, C16) ---------- */

  function menuMovil() {
    var nav = document.getElementById('menu-principal');
    if (!nav) return;

    var boton = nav.querySelector('.menu-principal__boton');
    var lista = nav.querySelector('ul');
    if (!boton || !lista) return;

    nav.classList.add('js-menu');
    boton.setAttribute('aria-expanded', 'false');

    function abierto() {
      return nav.classList.contains('menu-principal--abierto');
    }

    function cambiar(estado) {
      nav.classList.toggle('menu-principal--abierto', estado);
      boton.setAttribute('aria-expanded', estado ? 'true' : 'false');
    }

    boton.addEventListener('click', function () {
      cambiar(!abierto());
    });

    document.addEventListener('keydown', function (evento) {
      if (evento.key === 'Escape' && abierto()) {
        cambiar(false);
        foco(boton);
      }
    });

    document.addEventListener('click', function (evento) {
      if (!abierto()) return;
      if (!nav.contains(evento.target)) cambiar(false);
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 899 && abierto()) cambiar(false);
    });
  }

  function marcarMenuActivo() {
    var nav = document.getElementById('menu-principal');
    if (!nav) return;

    var actual = window.location.pathname.split('/').pop() || 'index.html';
    if (!/\.html$/i.test(actual)) actual = 'index.html';

    $$('a[href]', nav).forEach(function (enlace) {
      var destino = enlace.getAttribute('href').split('#')[0].split('?')[0];
      if (destino === actual) enlace.setAttribute('aria-current', 'page');
      else enlace.removeAttribute('aria-current');
    });
  }

  /* ---------- Descargas ---------- */

  function descargar(nombre, contenido, tipo) {
    var blob = new Blob([contenido], { type: tipo || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var enlace = crear('a', { attrs: { href: url, download: nombre, hidden: 'hidden' } });

    document.body.appendChild(enlace);
    enlace.click();
    document.body.removeChild(enlace);
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function descargarCSV(nombre, filas) {
    descargar(nombre, '\ufeff' + EM.aCSV(filas), 'text/csv;charset=utf-8');
  }

  function nombreArchivo(base, extension) {
    return base + '-' + EM.hoyISO() + '.' + (extension || 'csv');
  }

  /* ---------- Varios ---------- */

  function irA(elemento) {
    if (!elemento) return;
    if (typeof elemento.scrollIntoView === 'function') {
      elemento.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (elemento.hasAttribute('tabindex') || typeof elemento.focus === 'function') {
      foco(elemento);
    }
  }

  function iniciar() {
    marcarMenuActivo();
    menuMovil();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }

  return {
    $: $,
    $$: $$,
    crear: crear,
    celda: celda,
    fila: fila,
    botonAccion: botonAccion,
    etiquetaEstado: etiquetaEstado,
    vaciar: vaciar,
    mostrar: mostrar,
    foco: foco,
    marcarError: marcarError,
    irA: irA,

    mensaje: mensaje,
    limpiarMensaje: limpiarMensaje,
    exito: exito,
    error: error,
    aviso: aviso,
    anunciar: anunciar,
    confirmar: confirmar,

    menuMovil: menuMovil,
    marcarMenuActivo: marcarMenuActivo,

    descargar: descargar,
    descargarCSV: descargarCSV,
    nombreArchivo: nombreArchivo
  };
})();
