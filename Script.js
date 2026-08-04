/* ============================================================
   GymLog — script.js
   JavaScript puro (vanilla), sin Node.js ni frameworks.
   Se ejecuta igual en Inicio.html, Ejercicios.html y Perfil.html;
   cada bloque revisa si los elementos que necesita existen antes
   de usarlos, así el mismo archivo sirve para las tres páginas.
   ============================================================ */

(function () {
  "use strict";

  /* ---------- Utilidades de almacenamiento (localStorage) ---------- */
  function leerJSON(clave, porDefecto) {
    try {
      var valor = localStorage.getItem(clave);
      return valor ? JSON.parse(valor) : porDefecto;
    } catch (e) {
      return porDefecto;
    }
  }
  function guardarJSON(clave, valor) {
    localStorage.setItem(clave, JSON.stringify(valor));
  }

  /* ============================================================
     NOMBRE DE USUARIO (compartido entre las 3 páginas)
     ============================================================ */
  function aplicarNombreGuardado() {
    var nombre = localStorage.getItem("gymlog_nombre");
    if (!nombre) return;

    var navUser = document.getElementById("navbar-user");
    if (navUser) navUser.textContent = nombre;

    var perfilNombre = document.getElementById("profile-nombre");
    if (perfilNombre) perfilNombre.textContent = nombre;

    var perfilHeader = document.getElementById("profile-header-nombre");
    if (perfilHeader) perfilHeader.textContent = "Datos de " + nombre;

    var inputNombre = document.getElementById("input-nombre");
    if (inputNombre) inputNombre.value = nombre;
  }

  /* ============================================================
     PÁGINA: Inicio.html
     ============================================================ */
  function iniciarPaginaInicio() {
    var inputBuscar = document.getElementById("input-buscar");
    var listaPopulares = document.getElementById("lista-populares");
    var formSerie = document.getElementById("form-serie");
    var feed = document.getElementById("feed-entrenamientos");
    var tablaProgreso = document.getElementById("tabla-progreso");

    // --- Filtro en vivo sobre "Populares" mientras se escribe ---
    if (inputBuscar && listaPopulares) {
      inputBuscar.addEventListener("input", function () {
        var texto = inputBuscar.value.trim().toLowerCase();
        var enlaces = listaPopulares.querySelectorAll("a");
        enlaces.forEach(function (a) {
          var coincide = a.textContent.toLowerCase().indexOf(texto) !== -1;
          a.style.display = coincide ? "" : "none";
        });
      });
    }

    // --- Clic en un ejercicio "Popular" precarga el formulario de abajo ---
    if (listaPopulares && formSerie) {
      listaPopulares.addEventListener("click", function (evento) {
        var enlace = evento.target.closest("a");
        if (!enlace) return;
        evento.preventDefault();
        var nombreEjercicio = enlace.textContent.split(":")[0].trim();
        precargarEjercicio(nombreEjercicio);
      });
    }

    // --- Si venimos de Ejercicios.html con un ejercicio elegido ---
    var elegido = localStorage.getItem("gymlog_ejercicio_elegido");
    if (elegido) {
      precargarEjercicio(elegido);
      localStorage.removeItem("gymlog_ejercicio_elegido");
    }

    function precargarEjercicio(nombre) {
      var campoEjercicio = document.getElementById("serie-ejercicio");
      if (campoEjercicio) campoEjercicio.value = nombre;
      var tituloForm = formSerie.closest(".card").querySelector(".card-title td");
      if (tituloForm) tituloForm.textContent = "Añadir Registro: " + nombre + " (Hoy)";
      formSerie.scrollIntoView && formSerie.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    // --- Envío del formulario "Añadir Serie" ---
    if (formSerie && feed) {
      formSerie.addEventListener("submit", function (evento) {
        evento.preventDefault();

        var ejercicio = (document.getElementById("serie-ejercicio") || {}).value || "Ejercicio";
        var fecha = (document.getElementById("serie-fecha") || {}).value || "";

        var series = [];
        for (var i = 1; i <= 3; i++) {
          var peso = document.getElementById("serie" + i + "_peso");
          var reps = document.getElementById("serie" + i + "_reps");
          if (peso && reps && peso.value !== "" && reps.value !== "") {
            series.push({ peso: Number(peso.value), reps: Number(reps.value) });
          }
        }

        if (series.length === 0) {
          alert("Completá al menos una serie antes de añadir el registro.");
          return;
        }

        var pesoMax = Math.max.apply(null, series.map(function (s) { return s.peso; }));

        var registro = {
          ejercicio: ejercicio,
          fecha: fecha,
          series: series,
          pesoMax: pesoMax
        };

        agregarAlFeed(registro);
        guardarRegistro(registro);

        if (ejercicio.toLowerCase().indexOf("sentadilla") !== -1) {
          agregarFilaProgreso(pesoMax);
        }

        formSerie.reset();
      });
    }

    function agregarAlFeed(registro) {
      var item = document.createElement("div");
      item.className = "feed-item";
      item.innerHTML =
        '<span class="feed-icon">🏋️</span>' +
        '<span class="feed-meta"><b>' + escaparHTML(registro.ejercicio) + "</b>" +
        registro.pesoMax + " kg &middot; " + registro.series.length + " series &middot; " + escaparHTML(registro.fecha) +
        "</span>";
      feed.insertBefore(item, feed.firstChild);
    }

    function agregarFilaProgreso(pesoMax) {
      if (!tablaProgreso) return;
      var filas = tablaProgreso.querySelectorAll("tr");
      var proximaSemana = filas.length; // la primera fila es el encabezado
      var fila = document.createElement("tr");
      fila.innerHTML = "<td>" + proximaSemana + "</td><td>" + pesoMax + "</td>";
      tablaProgreso.appendChild(fila);
    }

    function guardarRegistro(registro) {
      var registros = leerJSON("gymlog_registros", []);
      registros.unshift(registro);
      guardarJSON("gymlog_registros", registros);
    }

    // --- Cargar registros guardados de sesiones anteriores ---
    var registrosGuardados = leerJSON("gymlog_registros", []);
    if (feed && registrosGuardados.length > 0) {
      registrosGuardados.slice().reverse().forEach(agregarAlFeed);
    }
  }

  /* ============================================================
     PÁGINA: Ejercicios.html
     ============================================================ */
  function iniciarPaginaEjercicios() {
    var tabla = document.getElementById("tabla-ejercicios");
    if (!tabla) return;

    // --- Filtrar filas según ?buscar=... en la URL (viene del buscador de Inicio) ---
    var params = new URLSearchParams(window.location.search);
    var termino = (params.get("buscar") || "").trim().toLowerCase();
    if (termino) {
      var filas = tabla.querySelectorAll("tr");
      filas.forEach(function (fila) {
        var nombre = fila.querySelector(".ex-name");
        if (!nombre) return;
        var coincide = nombre.textContent.toLowerCase().indexOf(termino) !== -1;
        fila.style.display = coincide ? "" : "none";
      });
    }

    // --- Clic en "+ Añadir" guarda el ejercicio elegido y va a Inicio ---
    tabla.addEventListener("click", function (evento) {
      var enlace = evento.target.closest("a.action-link");
      if (!enlace) return;
      var ejercicio = enlace.getAttribute("data-ejercicio");
      if (ejercicio) {
        localStorage.setItem("gymlog_ejercicio_elegido", ejercicio);
      }
      // se deja que el href navegue normalmente a Inicio.html#inicio
    });
  }

  /* ============================================================
     PÁGINA: Perfil.html
     ============================================================ */
  function iniciarPaginaPerfil() {
    var form = document.getElementById("form-perfil");
    var entrenamientosCelda = document.getElementById("profile-entrenamientos");

    // --- Entrenamientos totales = base del perfil + registros guardados ---
    if (entrenamientosCelda) {
      var base = parseInt(entrenamientosCelda.textContent, 10) || 0;
      var registros = leerJSON("gymlog_registros", []);
      entrenamientosCelda.textContent = base + registros.length;
    }

    if (!form) return;
    form.addEventListener("submit", function (evento) {
      evento.preventDefault();
      var input = document.getElementById("input-nombre");
      var nuevoNombre = input.value.trim();
      if (!nuevoNombre) {
        alert("El nombre no puede estar vacío.");
        return;
      }
      localStorage.setItem("gymlog_nombre", nuevoNombre);
      aplicarNombreGuardado();

      var boton = form.querySelector('input[type="submit"]');
      if (boton) {
        var textoOriginal = boton.value;
        boton.value = "¡Guardado!";
        setTimeout(function () { boton.value = textoOriginal; }, 1500);
      }
    });
  }

  /* ---------- Helper: evitar inyección de HTML al insertar texto ---------- */
  function escaparHTML(texto) {
    var div = document.createElement("div");
    div.textContent = texto;
    return div.innerHTML;
  }

  /* ============================================================
     PUNTO DE ENTRADA
     ============================================================ */
  document.addEventListener("DOMContentLoaded", function () {
    aplicarNombreGuardado();
    iniciarPaginaInicio();
    iniciarPaginaEjercicios();
    iniciarPaginaPerfil();
  });
})();
