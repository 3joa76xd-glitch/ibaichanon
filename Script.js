/* /* ============================================================
   GymLog — script.js
   JavaScript puro (vanilla), sin Node.js, sin frameworks
   y SIN localStorage: todo vive únicamente en memoria mientras
   la página está abierta. Al recargar o navegar, los datos
   agregados se pierden (comportamiento esperado sin storage).
   ============================================================ */

(function () {
  "use strict";

  /* ============================================================
     PÁGINA: Inicio.html
     ============================================================ */
  function iniciarPaginaInicio() {
    var inputBuscar = document.getElementById("input-buscar");
    var listaPopulares = document.getElementById("lista-populares");
    var formSerie = document.getElementById("form-serie");
    var feed = document.getElementById("feed-entrenamientos");
    var tablaProgreso = document.getElementById("tabla-progreso");

    if (!formSerie) return; // no estamos en Inicio.html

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
    if (listaPopulares) {
      listaPopulares.addEventListener("click", function (evento) {
        var enlace = evento.target.closest("a");
        if (!enlace) return;
        evento.preventDefault();
        var nombreEjercicio = enlace.textContent.split(":")[0].trim();
        precargarEjercicio(nombreEjercicio);
      });
    }

    // --- Si venimos de Ejercicios.html con ?ejercicio=... en la URL ---
    var params = new URLSearchParams(window.location.search);
    var ejercicioDesdeURL = params.get("ejercicio");
    if (ejercicioDesdeURL) {
      precargarEjercicio(ejercicioDesdeURL);
    }

    function precargarEjercicio(nombre) {
      var campoEjercicio = document.getElementById("serie-ejercicio");
      if (campoEjercicio) campoEjercicio.value = nombre;
      var tituloForm = formSerie.closest(".card").querySelector(".card-title td");
      if (tituloForm) tituloForm.textContent = "Añadir Registro: " + nombre + " (Hoy)";
      formSerie.scrollIntoView && formSerie.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    // --- Envío del formulario "Añadir Serie" ---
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

      if (feed) {
        var item = document.createElement("div");
        item.className = "feed-item";
        item.innerHTML =
          '<span class="feed-icon">🏋️</span>' +
          '<span class="feed-meta"><b>' + escaparHTML(ejercicio) + "</b>" +
          pesoMax + " kg &middot; " + series.length + (series.length === 1 ? " serie" : " series") + " &middot; " + escaparHTML(fecha) +
          "</span>";
        feed.insertBefore(item, feed.firstChild);
      }

      if (tablaProgreso && ejercicio.toLowerCase().indexOf("sentadilla") !== -1) {
        var filas = tablaProgreso.querySelectorAll("tr");
        var proximaSemana = filas.length; // la primera fila es el encabezado
        var fila = document.createElement("tr");
        fila.innerHTML = "<td>" + proximaSemana + "</td><td>" + pesoMax + "</td>";
        tablaProgreso.appendChild(fila);
      }

      formSerie.reset();
    });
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

    // --- Clic en "+ Añadir": manda el ejercicio elegido a Inicio.html por la URL ---
    tabla.addEventListener("click", function (evento) {
      var enlace = evento.target.closest("a.action-link");
      if (!enlace) return;
      var ejercicio = enlace.getAttribute("data-ejercicio");
      if (ejercicio) {
        evento.preventDefault();
        window.location.href = "Inicio.html?ejercicio=" + encodeURIComponent(ejercicio) + "#inicio";
      }
    });
  }

  /* ============================================================
     PÁGINA: Perfil.html
     ============================================================ */
  function iniciarPaginaPerfil() {
    var form = document.getElementById("form-perfil");
    if (!form) return;

    form.addEventListener("submit", function (evento) {
      evento.preventDefault();
      var input = document.getElementById("input-nombre");
      var nuevoNombre = input.value.trim();
      if (!nuevoNombre) {
        alert("El nombre no puede estar vacío.");
        return;
      }

      var navUser = document.getElementById("navbar-user");
      if (navUser) navUser.textContent = nuevoNombre;

      var perfilNombre = document.getElementById("profile-nombre");
      if (perfilNombre) perfilNombre.textContent = nuevoNombre;

      var perfilHeader = document.getElementById("profile-header-nombre");
      if (perfilHeader) perfilHeader.textContent = "Datos de " + nuevoNombre;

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
    iniciarPaginaInicio();
    iniciarPaginaEjercicios();
    iniciarPaginaPerfil();
  });
})();

