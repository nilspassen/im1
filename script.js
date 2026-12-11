/* ==========================================================================
   script.js – RUHIGE. Website
   Inhalt:
   1. Light/Dark-Mode
   2. Mobiles Menü
   3. Kontaktformular (läuft nur, wenn das Formular auf der Seite ist)
   ========================================================================== */


/* ##########################################################################
   1. theme
   ########################################################################## */
/* ==========================================================================
   theme.js – Light/Dark-Mode
   - Das Inline-Script im <head> setzt data-theme schon vor dem ersten Paint.
   - Hier: Toggle-Buttons verbinden, Wahl speichern, Systemwechsel beachten.
   ========================================================================== */

(function () {
  "use strict";

  var STORAGE_KEY = "ruhige-theme";
  var root = document.documentElement;
  var media = window.matchMedia("(prefers-color-scheme: dark)");

  function getStored() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return null;
    }
  }

  function store(theme) {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (e) {
      /* z. B. privater Modus – Wahl gilt dann nur für diese Seite */
    }
  }

  /* Alle Toggles auf der Seite (Header + Mobile-Menü) synchron halten */
  function updateToggles(theme) {
    var segments = document.querySelectorAll("[data-theme-value]");
    segments.forEach(function (seg) {
      var active = seg.getAttribute("data-theme-value") === theme;
      seg.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    updateToggles(theme);
  }

  function init() {
    var current = root.getAttribute("data-theme") || (media.matches ? "dark" : "light");
    applyTheme(current);

    /* Klick auf ein Segment */
    document.addEventListener("click", function (event) {
      var seg = event.target.closest("[data-theme-value]");
      if (!seg) return;
      var theme = seg.getAttribute("data-theme-value");
      applyTheme(theme);
      store(theme);
    });

    /* Systemeinstellung ändert sich – nur folgen, wenn nichts gespeichert ist */
    media.addEventListener("change", function (event) {
      if (!getStored()) {
        applyTheme(event.matches ? "dark" : "light");
      }
    });

    /* Übergänge erst nach dem ersten Paint aktivieren (kein Aufblitzen) */
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        root.classList.remove("no-transition");
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();


/* ##########################################################################
   2. menu
   ########################################################################## */
/* ==========================================================================
   menu.js – mobiles Vollbild-Menü
   - Öffnen/Schliessen, ESC schliesst, Body-Scroll gesperrt
   - Fokus bleibt im Menü (Focus-Trap) und springt danach zurück
   ========================================================================== */

(function () {
  "use strict";

  function init() {
    var menu = document.getElementById("mobile-menu");
    var openBtn = document.querySelector("[data-menu-open]");
    if (!menu || !openBtn) return;

    var closeBtn = menu.querySelector("[data-menu-close]");
    var FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

    function focusables() {
      return Array.prototype.slice.call(menu.querySelectorAll(FOCUSABLE));
    }

    function open() {
      menu.classList.add("is-open");
      menu.removeAttribute("inert");
      menu.setAttribute("aria-hidden", "false");
      openBtn.setAttribute("aria-expanded", "true");
      document.body.classList.add("is-locked");
      closeBtn.focus();
    }

    function close() {
      menu.classList.remove("is-open");
      menu.setAttribute("inert", "");
      menu.setAttribute("aria-hidden", "true");
      openBtn.setAttribute("aria-expanded", "false");
      document.body.classList.remove("is-locked");
      openBtn.focus();
    }

    function isOpen() {
      return menu.classList.contains("is-open");
    }

    openBtn.addEventListener("click", open);
    closeBtn.addEventListener("click", close);

    /* Klick auf einen Link im Menü schliesst es */
    menu.addEventListener("click", function (event) {
      if (event.target.closest("a[href]")) close();
    });

    document.addEventListener("keydown", function (event) {
      if (!isOpen()) return;

      if (event.key === "Escape") {
        close();
        return;
      }

      /* Focus-Trap */
      if (event.key === "Tab") {
        var items = focusables();
        var first = items[0];
        var last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });

    /* Wird das Fenster breiter als Mobile, Menü schliessen */
    window.matchMedia("(min-width: 900px)").addEventListener("change", function (event) {
      if (event.matches && isOpen()) close();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();


/* ##########################################################################
   3. form
   ########################################################################## */
/* ==========================================================================
   form.js – Kontaktformular
   - Prüft Pflichtfelder, E-Mail-Format und Einwilligung
   - Zeigt Fehler direkt unter dem Feld
   - Versand: Es gibt noch kein Backend. Nach erfolgreicher Prüfung wird das
     Mailprogramm mit vorausgefüllter Nachricht geöffnet (mailto).
     Später kann hier z. B. Formspree oder ein eigener Endpoint stehen.
   ========================================================================== */

(function () {
  "use strict";

  var RECIPIENT = "ruhige.dept@gmail.com";
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  var MESSAGES = {
    name: "Please enter your name.",
    email: "Please enter a valid email address.",
    message: "Please write a short message.",
    consent: "Please agree so we can answer your request."
  };

  function init() {
    var form = document.getElementById("contact-form");
    if (!form) return;

    var status = document.getElementById("form-status");

    function setError(name, message) {
      var input = form.elements[name];
      var wrapper = input.closest(".field, .checkbox");
      var error = document.getElementById(name + "-error");
      if (message) {
        wrapper.classList.add("has-error");
        input.setAttribute("aria-invalid", "true");
        error.textContent = message;
        error.hidden = false;
      } else {
        wrapper.classList.remove("has-error");
        input.removeAttribute("aria-invalid");
        error.textContent = "";
        error.hidden = true;
      }
    }

    function validateField(name) {
      var input = form.elements[name];
      var ok = true;
      if (name === "email") ok = EMAIL_RE.test(input.value.trim());
      else if (name === "consent") ok = input.checked;
      else ok = input.value.trim().length > 0;
      setError(name, ok ? "" : MESSAGES[name]);
      return ok;
    }

    var required = ["name", "email", "message", "consent"];

    /* Fehler verschwinden, sobald das Feld korrigiert wird */
    required.forEach(function (name) {
      var input = form.elements[name];
      var evt = input.type === "checkbox" ? "change" : "input";
      input.addEventListener(evt, function () {
        if (input.getAttribute("aria-invalid") === "true") validateField(name);
      });
      if (input.type !== "checkbox") {
        input.addEventListener("blur", function () {
          if (input.value.trim()) validateField(name);
        });
      }
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      status.hidden = true;

      var firstInvalid = null;
      required.forEach(function (name) {
        if (!validateField(name) && !firstInvalid) firstInvalid = form.elements[name];
      });

      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      var data = {
        name: form.elements.name.value.trim(),
        email: form.elements.email.value.trim(),
        company: form.elements.company.value.trim(),
        message: form.elements.message.value.trim()
      };

      var subject = "Request from " + data.name + (data.company ? " (" + data.company + ")" : "");
      var body =
        data.message +
        "\n\n—\n" +
        data.name +
        "\n" +
        data.email +
        (data.company ? "\n" + data.company : "");

      window.location.href =
        "mailto:" + RECIPIENT +
        "?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(body);

      status.textContent = "Thanks! Your email app should open now – just hit send.";
      status.hidden = false;
      form.reset();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
