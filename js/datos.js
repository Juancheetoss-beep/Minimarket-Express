/* ============================================================
   Express Minimarket — datos.js
   Capa de datos compartida: persistencia en localStorage (RF17),
   usuarios y roles (RF18, RF19), indicadores y reportes (RF14, RF20).
   Se carga antes que ui.js, sesion.js y js/pantallas/*.js.
   No usa módulos ES: funciona abriendo el HTML con file://.
   ============================================================ */

var EM = (function () {
  'use strict';

  var VERSION = 2;

  var CLAVES = {
    productos: 'em_productos',
    ventas: 'em_ventas',
    compras: 'em_compras',
    proveedores: 'em_proveedores',
    movimientos: 'em_movimientos',
    desestimadas: 'em_alertas_desestimadas',
    usuarios: 'em_usuarios',
    sesion: 'em_sesion',
    version: 'em_version'
  };

  var ROLES = {
    administrador: {
      nombre: 'Administrador(a)',
      descripcion: 'Responsable general de la tienda: gestiona productos, compras, dinero, proveedores, reportes y el acceso de los usuarios.',
      permisos: [
        'Registrar, editar y dar de baja productos',
        'Registrar y consultar ventas',
        'Registrar y consultar compras',
        'Administrar el directorio de proveedores',
        'Registrar ingresos y egresos y consultar el balance',
        'Consultar reportes y exportarlos',
        'Administrar usuarios y roles',
        'Ver el panel general y las alertas de stock',
        'Administrar su perfil de usuario'
      ]
    },
    vendedor: {
      nombre: 'Vendedor(a) / Cajista',
      descripcion: 'Encargado de la atención al cliente y de las ventas del día en el mostrador.',
      permisos: [
        'Registrar ventas',
        'Consultar el historial de ventas',
        'Consultar los productos disponibles y su stock',
        'Ver el panel general de la tienda',
        'Administrar su perfil de usuario'
      ]
    }
  };

  var CATEGORIAS = [
    'Alimentos',
    'Bebidas',
    'Lácteos',
    'Panadería',
    'Aseo',
    'Cuidado personal',
    'Otros'
  ];

  /* ---------- Almacenamiento ---------- */

  function leer(clave, defecto) {
    try {
      var crudo = localStorage.getItem(clave);
      return crudo === null ? defecto : JSON.parse(crudo);
    } catch (error) {
      return defecto;
    }
  }

  function guardar(clave, valor) {
    try {
      localStorage.setItem(clave, JSON.stringify(valor));
      return true;
    } catch (error) {
      return false;
    }
  }

  function borrar(clave) {
    try {
      localStorage.removeItem(clave);
    } catch (error) {
      /* Sin almacenamiento disponible: la aplicación sigue funcionando en memoria. */
    }
  }

  function listaDe(clave) {
    var datos = leer(clave, []);
    return Array.isArray(datos) ? datos : [];
  }

  /* ---------- Utilidades generales ---------- */

  function nuevoId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function numero(valor) {
    var n = Number(valor);
    return isFinite(n) ? n : 0;
  }

  function redondear(valor) {
    return Math.round((numero(valor) + Number.EPSILON) * 100) / 100;
  }

  function moneda(monto) {
    return numero(monto).toLocaleString('es', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function porcentaje(parte, total) {
    return total > 0 ? redondear((numero(parte) * 100) / numero(total)) : 0;
  }

  function pluralizar(cantidad, singular, plural) {
    return numero(cantidad) === 1 ? singular : plural;
  }

  /* ---------- Fechas ---------- */

  function aFecha(valor) {
    if (!valor) return null;
    if (valor instanceof Date) return valor;
    var texto = String(valor);
    var soloDia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
    if (soloDia) {
      return new Date(Number(soloDia[1]), Number(soloDia[2]) - 1, Number(soloDia[3]));
    }
    var fecha = new Date(texto);
    return isNaN(fecha.getTime()) ? null : fecha;
  }

  function dosDigitos(valor) {
    return (valor < 10 ? '0' : '') + valor;
  }

  function fechaInput(valor) {
    var fecha = aFecha(valor);
    if (!fecha) return '';
    return fecha.getFullYear() + '-' + dosDigitos(fecha.getMonth() + 1) + '-' + dosDigitos(fecha.getDate());
  }

  function hoyISO() {
    return fechaInput(new Date());
  }

  function diaHace(dias) {
    var fecha = new Date();
    fecha.setDate(fecha.getDate() - Number(dias || 0));
    return fechaInput(fecha);
  }

  function fechaHora(iso) {
    var fecha = aFecha(iso);
    return fecha ? fecha.toLocaleString('es') : '';
  }

  function fechaCorta(iso) {
    var fecha = aFecha(iso);
    return fecha ? fecha.toLocaleDateString('es') : '';
  }

  function fechaLarga(iso) {
    var fecha = aFecha(iso);
    if (!fecha) return '';
    return fecha.toLocaleDateString('es', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }

  function esHoy(valor) {
    return fechaInput(valor) === hoyISO();
  }

  function enRango(valor, desde, hasta) {
    var dia = fechaInput(valor);
    if (!dia) return false;
    if (desde && dia < desde) return false;
    if (hasta && dia > hasta) return false;
    return true;
  }

  function rangoUltimosDias(dias) {
    var cantidad = Number(dias) > 0 ? Number(dias) : 30;
    return { desde: diaHace(cantidad - 1), hasta: hoyISO() };
  }

  function ordenarPorFechaDesc(lista) {
    return lista.slice().sort(function (a, b) {
      return new Date(b.fecha).getTime() - new Date(a.fecha).getTime();
    });
  }

  /* ---------- Productos ---------- */

  function productos() { return listaDe(CLAVES.productos); }
  function guardarProductos(lista) { return guardar(CLAVES.productos, lista); }

  function productosActivos() {
    return productos().filter(function (p) { return p.activo !== false; });
  }

  function productosInactivos() {
    return productos().filter(function (p) { return p.activo === false; });
  }

  function buscarProducto(id) {
    return productos().find(function (p) { return p.id === id; }) || null;
  }

  function guardarProducto(producto) {
    var lista = productos();
    var datos = Object.assign({}, producto);
    if (datos.id) {
      var indice = lista.findIndex(function (p) { return p.id === datos.id; });
      if (indice !== -1) {
        lista[indice] = Object.assign({}, lista[indice], datos);
        guardarProductos(lista);
        return lista[indice];
      }
    }
    datos.id = datos.id || nuevoId();
    datos.activo = datos.activo !== false;
    lista.push(datos);
    guardarProductos(lista);
    return datos;
  }

  function cambiarEstadoProducto(id, activo) {
    var lista = productos();
    var producto = lista.find(function (p) { return p.id === id; });
    if (!producto) return null;
    producto.activo = Boolean(activo);
    guardarProductos(lista);
    return producto;
  }

  function esStockBajo(producto) {
    return producto && typeof producto.minimo === 'number' &&
      numero(producto.cantidad) <= numero(producto.minimo);
  }

  function categorias() {
    var usadas = productos().map(function (p) { return p.categoria; })
      .filter(function (c) { return Boolean(c); });
    return CATEGORIAS.concat(usadas).filter(function (categoria, indice, todas) {
      return todas.indexOf(categoria) === indice;
    });
  }

  /* ---------- Ventas ---------- */

  function ventas() { return listaDe(CLAVES.ventas); }
  function guardarVentas(lista) { return guardar(CLAVES.ventas, lista); }

  function ventasEnRango(desde, hasta) {
    return ordenarPorFechaDesc(ventas().filter(function (v) {
      return enRango(v.fecha, desde, hasta);
    }));
  }

  function unidadesDeVenta(venta) {
    return (venta.items || []).reduce(function (total, item) {
      return total + numero(item.cantidad);
    }, 0);
  }

  /* ---------- Compras ---------- */

  function compras() { return listaDe(CLAVES.compras); }
  function guardarCompras(lista) { return guardar(CLAVES.compras, lista); }

  function comprasEnRango(desde, hasta) {
    return ordenarPorFechaDesc(compras().filter(function (c) {
      return enRango(c.fecha, desde, hasta);
    }));
  }

  /* ---------- Proveedores ---------- */

  function proveedores() { return listaDe(CLAVES.proveedores); }
  function guardarProveedores(lista) { return guardar(CLAVES.proveedores, lista); }

  function buscarProveedor(id) {
    return proveedores().find(function (p) { return p.id === id; }) || null;
  }

  function comprasDeProveedor(id) {
    return compras().filter(function (c) { return c.proveedorId === id; });
  }

  /* ---------- Movimientos de dinero ---------- */

  function movimientos() { return listaDe(CLAVES.movimientos); }
  function guardarMovimientos(lista) { return guardar(CLAVES.movimientos, lista); }

  function movimientosEnRango(desde, hasta) {
    return ordenarPorFechaDesc(movimientos().filter(function (m) {
      return enRango(m.fecha, desde, hasta);
    }));
  }

  function balance() {
    return redondear(movimientos().reduce(function (total, m) {
      return total + (m.tipo === 'ingreso' ? numero(m.monto) : -numero(m.monto));
    }, 0));
  }

  function balanceEnRango(desde, hasta) {
    return redondear(movimientosEnRango(desde, hasta).reduce(function (total, m) {
      return total + (m.tipo === 'ingreso' ? numero(m.monto) : -numero(m.monto));
    }, 0));
  }

  /* ---------- Alertas de stock (RF16) ---------- */

  function alertasDesestimadas() {
    return listaDe(CLAVES.desestimadas);
  }

  function desestimarAlerta(id) {
    var lista = alertasDesestimadas();
    if (lista.indexOf(id) === -1) {
      lista.push(id);
      guardar(CLAVES.desestimadas, lista);
    }
  }

  function reactivarAlerta(id) {
    guardar(CLAVES.desestimadas, alertasDesestimadas().filter(function (x) {
      return x !== id;
    }));
  }

  function alertasStock() {
    var desestimadas = alertasDesestimadas();
    return productosActivos().filter(function (p) {
      return esStockBajo(p) && desestimadas.indexOf(p.id) === -1;
    });
  }

  /* ---------- Indicadores del panel (RF14) ---------- */

  function totalVentasHoy() {
    return redondear(ventas().reduce(function (total, v) {
      return esHoy(v.fecha) ? total + numero(v.total) : total;
    }, 0));
  }

  function cantidadVentasHoy() {
    return ventas().filter(function (v) { return esHoy(v.fecha); }).length;
  }

  /* ---------- Reportes (RF20) ---------- */

  function resumenReporte(desde, hasta) {
    var ventasPeriodo = ventasEnRango(desde, hasta);
    var comprasPeriodo = comprasEnRango(desde, hasta);

    var totalVentas = ventasPeriodo.reduce(function (total, v) {
      return total + numero(v.total);
    }, 0);

    var unidades = ventasPeriodo.reduce(function (total, v) {
      return total + unidadesDeVenta(v);
    }, 0);

    var totalCompras = comprasPeriodo.reduce(function (total, c) {
      return total + numero(c.total);
    }, 0);

    return {
      cantidadVentas: ventasPeriodo.length,
      totalVentas: redondear(totalVentas),
      ticketPromedio: ventasPeriodo.length ? redondear(totalVentas / ventasPeriodo.length) : 0,
      unidades: unidades,
      cantidadCompras: comprasPeriodo.length,
      totalCompras: redondear(totalCompras),
      balance: redondear(totalVentas - totalCompras)
    };
  }

  function topProductos(desde, hasta, limite) {
    var acumulado = {};

    ventasEnRango(desde, hasta).forEach(function (venta) {
      (venta.items || []).forEach(function (item) {
        var clave = item.productoId || item.nombre;
        if (!acumulado[clave]) {
          acumulado[clave] = {
            productoId: item.productoId || '',
            nombre: item.nombre,
            unidades: 0,
            ingreso: 0
          };
        }
        acumulado[clave].unidades += numero(item.cantidad);
        acumulado[clave].ingreso += numero(item.cantidad) * numero(item.precio);
      });
    });

    var filas = Object.keys(acumulado).map(function (clave) {
      return acumulado[clave];
    });

    filas.sort(function (a, b) {
      return b.unidades - a.unidades || b.ingreso - a.ingreso;
    });

    var totalIngresos = filas.reduce(function (total, fila) {
      return total + fila.ingreso;
    }, 0);

    filas.forEach(function (fila) {
      fila.ingreso = redondear(fila.ingreso);
      fila.participacion = porcentaje(fila.ingreso, totalIngresos);
    });

    return filas.slice(0, Number(limite) > 0 ? Number(limite) : 10);
  }

  function ultimasOperaciones(limite) {
    var operaciones = ventas().map(function (venta) {
      return {
        tipo: 'venta',
        fecha: venta.fecha,
        detalle: (venta.items || []).map(function (item) {
          return item.nombre + ' x ' + item.cantidad;
        }).join(', '),
        monto: numero(venta.total)
      };
    }).concat(compras().map(function (compra) {
      return {
        tipo: 'compra',
        fecha: compra.fecha,
        detalle: (compra.proveedorNombre || 'Proveedor') + ' · ' +
          (compra.items || []).length + ' ' + pluralizar((compra.items || []).length, 'producto', 'productos'),
        monto: numero(compra.total)
      };
    }));

    return ordenarPorFechaDesc(operaciones).slice(0, Number(limite) > 0 ? Number(limite) : 3);
  }

  /* ---------- Usuarios, roles y sesión (RF18, RF19) ---------- */

  function usuarios() {
    var lista = listaDe(CLAVES.usuarios);
    if (lista.length === 0) {
      lista = usuariosSemilla();
      guardar(CLAVES.usuarios, lista);
    }
    return lista;
  }

  function guardarUsuarios(lista) { return guardar(CLAVES.usuarios, lista); }

  function usuariosActivos() {
    return usuarios().filter(function (u) { return u.activo !== false; });
  }

  function usuarioPorId(id) {
    return usuarios().find(function (u) { return u.id === id; }) || null;
  }

  function usuarioPorNombre(nombre) {
    var buscado = String(nombre || '').trim().toLowerCase();
    return usuarios().find(function (u) {
      return String(u.usuario).toLowerCase() === buscado;
    }) || null;
  }

  function existeUsuario(nombre, exceptoId) {
    var encontrado = usuarioPorNombre(nombre);
    return Boolean(encontrado) && encontrado.id !== exceptoId;
  }

  function administradoresActivos() {
    return usuariosActivos().filter(function (u) { return u.rol === 'administrador'; });
  }

  function esUltimoAdministrador(id) {
    var admins = administradoresActivos();
    return admins.length === 1 && admins[0].id === id;
  }

  function buscarUsuario(usuario, clave) {
    var encontrado = usuarioPorNombre(usuario);
    if (!encontrado || encontrado.activo === false) return null;
    return encontrado.clave === String(clave) ? encontrado : null;
  }

  function usuarioActual() {
    var id = leer(CLAVES.sesion, null);
    if (!id) return null;
    var usuario = usuarioPorId(id);
    return usuario && usuario.activo !== false ? usuario : null;
  }

  function iniciarSesion(id) { return guardar(CLAVES.sesion, id); }

  function cerrarSesion() { borrar(CLAVES.sesion); }

  function datosRol(claveRol) {
    return ROLES[claveRol] || {
      nombre: 'Rol sin definir',
      descripcion: 'Este usuario no tiene un rol reconocido por el sistema.',
      permisos: []
    };
  }

  /* ---------- Respaldo y datos de demostración ---------- */

  function usuariosSemilla() {
    return [
      {
        id: 'u-admin',
        usuario: 'admin',
        clave: 'admin123',
        nombre: 'Ana Torres',
        rol: 'administrador',
        activo: true
      },
      {
        id: 'u-vendedor',
        usuario: 'vendedor',
        clave: 'vendedor123',
        nombre: 'Luis Ramírez',
        rol: 'vendedor',
        activo: true
      }
    ];
  }

  function hace(dias, horas, minutos) {
    var fecha = new Date();
    fecha.setDate(fecha.getDate() - Number(dias || 0));
    fecha.setHours(Number(horas || 0), Number(minutos || 0), 0, 0);
    return fecha.toISOString();
  }

  function semilla() {
    return {
      productos: [
        { id: 'p-arroz', nombre: 'Arroz 1 kg', categoria: 'Alimentos', precio: 4500, cantidad: 24, minimo: 8, activo: true },
        { id: 'p-aceite', nombre: 'Aceite 1 L', categoria: 'Alimentos', precio: 7800, cantidad: 12, minimo: 6, activo: true },
        { id: 'p-leche', nombre: 'Leche entera 1 L', categoria: 'Lácteos', precio: 5200, cantidad: 18, minimo: 6, activo: true },
        { id: 'p-pan', nombre: 'Pan tajado 500 g', categoria: 'Panadería', precio: 4800, cantidad: 3, minimo: 5, activo: true },
        { id: 'p-cafe', nombre: 'Café molido 500 g', categoria: 'Bebidas', precio: 12500, cantidad: 9, minimo: 4, activo: true },
        { id: 'p-azucar', nombre: 'Azúcar 1 kg', categoria: 'Alimentos', precio: 3900, cantidad: 15, minimo: 5, activo: true }
      ],
      proveedores: [
        { id: 'pr-cosecha', nombre: 'Distribuidora La Cosecha', contacto: 'María Gómez · 300 123 4567', productosTexto: 'Arroz, aceite y azúcar' },
        { id: 'pr-valle', nombre: 'Lácteos El Valle', contacto: 'Carlos Ruiz · 310 987 6543', productosTexto: 'Leche y derivados' },
        { id: 'pr-san-jose', nombre: 'Panificadora San José', contacto: 'Andrea Silva · 320 555 1122', productosTexto: 'Pan y productos de panadería' }
      ],
      ventas: [
        {
          id: 'v-hoy',
          fecha: hace(0, 9, 40),
          items: [
            { productoId: 'p-arroz', nombre: 'Arroz 1 kg', cantidad: 2, precio: 4500 },
            { productoId: 'p-leche', nombre: 'Leche entera 1 L', cantidad: 1, precio: 5200 }
          ],
          total: 14200
        },
        {
          id: 'v-ayer',
          fecha: hace(1, 17, 20),
          items: [
            { productoId: 'p-cafe', nombre: 'Café molido 500 g', cantidad: 1, precio: 12500 },
            { productoId: 'p-pan', nombre: 'Pan tajado 500 g', cantidad: 2, precio: 4800 }
          ],
          total: 22100
        },
        {
          id: 'v-hace-3',
          fecha: hace(3, 11, 5),
          items: [
            { productoId: 'p-aceite', nombre: 'Aceite 1 L', cantidad: 1, precio: 7800 },
            { productoId: 'p-azucar', nombre: 'Azúcar 1 kg', cantidad: 2, precio: 3900 },
            { productoId: 'p-arroz', nombre: 'Arroz 1 kg', cantidad: 1, precio: 4500 }
          ],
          total: 20100
        }
      ],
      compras: [
        {
          id: 'c-hace-2',
          fecha: diaHace(2),
          proveedorId: 'pr-cosecha',
          proveedorNombre: 'Distribuidora La Cosecha',
          items: [
            { productoId: 'p-arroz', nombre: 'Arroz 1 kg', cantidad: 6, costo: 3800 },
            { productoId: 'p-aceite', nombre: 'Aceite 1 L', cantidad: 4, costo: 6500 }
          ],
          total: 48800
        }
      ],
      movimientos: [
        { id: 'm-fondo', fecha: diaHace(6), concepto: 'Fondo inicial de caja', monto: 200000, tipo: 'ingreso' },
        { id: 'm-compra', fecha: diaHace(2), concepto: 'Compra a Distribuidora La Cosecha', monto: 48800, tipo: 'egreso' },
        { id: 'm-ventas', fecha: hoyISO(), concepto: 'Cobro de ventas del día', monto: 14200, tipo: 'ingreso' }
      ],
      usuarios: usuariosSemilla(),
      desestimadas: []
    };
  }

  function sembrarFaltantes() {
    var datos = semilla();
    ['productos', 'proveedores', 'ventas', 'compras', 'movimientos'].forEach(function (nombre) {
      var actual = leer(CLAVES[nombre], null);
      /* Solo siembra si la clave falta o está corrupta; una lista vacía es válida. */
      if (!Array.isArray(actual)) {
        guardar(CLAVES[nombre], datos[nombre]);
      }
    });

    var usuariosActuales = leer(CLAVES.usuarios, null);
    if (!Array.isArray(usuariosActuales) || usuariosActuales.length === 0) {
      guardar(CLAVES.usuarios, datos.usuarios);
    }

    if (!Array.isArray(leer(CLAVES.desestimadas, null))) {
      guardar(CLAVES.desestimadas, []);
    }
  }

  function inicializar() {
    /* Siembra tolerante: recupera datos faltantes o corruptos sin tocar la sesión. */
    sembrarFaltantes();
    guardar(CLAVES.version, VERSION);
    return VERSION;
  }

  function reiniciarDemo() {
    [
      CLAVES.productos,
      CLAVES.ventas,
      CLAVES.compras,
      CLAVES.proveedores,
      CLAVES.movimientos,
      CLAVES.desestimadas,
      CLAVES.version
    ].forEach(borrar);

    sembrarFaltantes();
    guardar(CLAVES.version, VERSION);
    return true;
  }

  /* ---------- Exportación CSV (RF20) ---------- */

  function celdaCSV(valor) {
    if (valor === null || valor === undefined) return '';
    var texto = typeof valor === 'number'
      ? String(redondear(valor)).replace('.', ',')
      : String(valor);
    if (/[";\r\n]/.test(texto)) {
      texto = '"' + texto.replace(/"/g, '""') + '"';
    }
    return texto;
  }

  function aCSV(filas) {
    return filas.map(function (fila) {
      return fila.map(celdaCSV).join(';');
    }).join('\r\n');
  }

  /* ---------- Arranque ---------- */

  inicializar();

  return {
    VERSION: VERSION,
    CLAVES: CLAVES,
    ROLES: ROLES,
    CATEGORIAS: CATEGORIAS,

    leer: leer,
    guardar: guardar,
    borrar: borrar,
    nuevoId: nuevoId,
    numero: numero,
    redondear: redondear,
    moneda: moneda,
    porcentaje: porcentaje,
    pluralizar: pluralizar,

    aFecha: aFecha,
    fechaInput: fechaInput,
    hoyISO: hoyISO,
    diaHace: diaHace,
    fechaHora: fechaHora,
    fechaCorta: fechaCorta,
    fechaLarga: fechaLarga,
    esHoy: esHoy,
    enRango: enRango,
    ordenarPorFechaDesc: ordenarPorFechaDesc,
    rangoUltimosDias: rangoUltimosDias,

    productos: productos,
    guardarProductos: guardarProductos,
    productosActivos: productosActivos,
    productosInactivos: productosInactivos,
    buscarProducto: buscarProducto,
    guardarProducto: guardarProducto,
    cambiarEstadoProducto: cambiarEstadoProducto,
    esStockBajo: esStockBajo,
    categorias: categorias,

    ventas: ventas,
    guardarVentas: guardarVentas,
    ventasEnRango: ventasEnRango,
    unidadesDeVenta: unidadesDeVenta,

    compras: compras,
    guardarCompras: guardarCompras,
    comprasEnRango: comprasEnRango,

    proveedores: proveedores,
    guardarProveedores: guardarProveedores,
    buscarProveedor: buscarProveedor,
    comprasDeProveedor: comprasDeProveedor,

    movimientos: movimientos,
    guardarMovimientos: guardarMovimientos,
    movimientosEnRango: movimientosEnRango,
    balance: balance,
    balanceEnRango: balanceEnRango,

    desestimarAlerta: desestimarAlerta,
    reactivarAlerta: reactivarAlerta,
    alertasStock: alertasStock,
    alertasDesestimadas: alertasDesestimadas,

    totalVentasHoy: totalVentasHoy,
    cantidadVentasHoy: cantidadVentasHoy,

    resumenReporte: resumenReporte,
    resumen: resumenReporte,
    topProductos: topProductos,
    ultimasOperaciones: ultimasOperaciones,

    usuarios: usuarios,
    guardarUsuarios: guardarUsuarios,
    usuariosActivos: usuariosActivos,
    usuarioPorId: usuarioPorId,
    usuarioPorNombre: usuarioPorNombre,
    existeUsuario: existeUsuario,
    administradoresActivos: administradoresActivos,
    esUltimoAdministrador: esUltimoAdministrador,
    buscarUsuario: buscarUsuario,
    usuarioActual: usuarioActual,
    iniciarSesion: iniciarSesion,
    cerrarSesion: cerrarSesion,
    datosRol: datosRol,

    inicializar: inicializar,
    reiniciarDemo: reiniciarDemo,
    aCSV: aCSV
  };
})();
