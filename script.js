/* script.js – RUHIGE.
   1. Light/Dark-Mode
   2. Handy-Menü
   3. Kontaktformular
   Die Datei wird im <head> geladen. Teil 1 läuft sofort,
   alles andere wartet, bis die Seite fertig geladen ist. */


/* ===== 1. Light/Dark-Mode ===== */
const THEME_KEY = "ruhige-theme";

/* Gespeicherte Wahl lesen und speichern
   (try/catch, falls der Browser den Speicher blockiert) */
function getSavedTheme() {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch (e) {
    return null;
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (e) {}
}

/* Theme setzen und den passenden Button als aktiv markieren */
function setTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  document.querySelectorAll("[data-theme-value]").forEach(function (button) {
    const active = button.getAttribute("data-theme-value") === theme;
    button.setAttribute("aria-pressed", active);
  });
}

/* Sofort beim Laden: gespeicherte Wahl, sonst die Systemeinstellung.
   So erscheint die Seite gleich in der richtigen Farbe. */
let startTheme = getSavedTheme();
if (startTheme !== "light" && startTheme !== "dark") {
  startTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
setTheme(startTheme);


/* ===== Sobald die Seite geladen ist ===== */
document.addEventListener("DOMContentLoaded", function () {
  setTheme(startTheme);
  initThemeButtons();
  initMenu();
  initForm();
});

function initThemeButtons() {
  document.querySelectorAll("[data-theme-value]").forEach(function (button) {
    button.addEventListener("click", function () {
      const theme = button.getAttribute("data-theme-value");
      setTheme(theme);
      saveTheme(theme);
    });
  });
}


/* ===== 2. Handy-Menü ===== */
function initMenu() {
  const menu = document.getElementById("mobile-menu");
  const openButton = document.querySelector("[data-menu-open]");
  const closeButton = document.querySelector("[data-menu-close]");

  /* isOpen = true öffnet das Menü, false schliesst es */
  function toggleMenu(isOpen) {
    menu.classList.toggle("is-open", isOpen);
    document.body.classList.toggle("is-locked", isOpen);
    openButton.setAttribute("aria-expanded", isOpen);
  }

  openButton.addEventListener("click", function () {
    toggleMenu(true);
  });

  closeButton.addEventListener("click", function () {
    toggleMenu(false);
  });

  /* Wird das Fenster breiter als 900px, Menü schliessen */
  window.matchMedia("(min-width: 900px)").addEventListener("change", function (event) {
    if (event.matches) toggleMenu(false);
  });
}


/* ===== 3. Kontaktformular =====
   Prüft Pflichtfelder, E-Mail und Einwilligung und zeigt Fehler unter dem Feld.
   Es gibt keinen Server: Ist alles korrekt, öffnet sich das Mailprogramm (mailto). */
function initForm() {
  const form = document.getElementById("contact-form");
  if (!form) return; /* nur auf der Kontaktseite */

  const status = document.getElementById("form-status");
  const required = ["name", "email", "message", "consent"];
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const messages = {
    name: "Please enter your name.",
    email: "Please enter a valid email address.",
    message: "Please write a short message.",
    consent: "Please agree so we can answer your request."
  };

  /* Fehler anzeigen (message) oder entfernen (leerer Text) */
  function setError(name, message) {
    const input = form.elements[name];
    const wrapper = input.closest(".field, .checkbox");
    const error = document.getElementById(name + "-error");
    wrapper.classList.toggle("has-error", message !== "");
    if (message) {
      input.setAttribute("aria-invalid", "true");
    } else {
      input.removeAttribute("aria-invalid");
    }
    error.textContent = message;
    error.hidden = message === "";
  }

  /* Ein Feld prüfen, gibt true (ok) oder false zurück */
  function validateField(name) {
    const input = form.elements[name];
    let ok;
    if (name === "email") {
      ok = emailPattern.test(input.value.trim());
    } else if (name === "consent") {
      ok = input.checked;
    } else {
      ok = input.value.trim() !== "";
    }
    setError(name, ok ? "" : messages[name]);
    return ok;
  }

  /* Fehler verschwinden, sobald das Feld korrigiert wird */
  required.forEach(function (name) {
    const input = form.elements[name];
    const eventName = input.type === "checkbox" ? "change" : "input";
    input.addEventListener(eventName, function () {
      if (input.getAttribute("aria-invalid") === "true") validateField(name);
    });
    if (input.type !== "checkbox") {
      input.addEventListener("blur", function () {
        if (input.value.trim()) validateField(name);
      });
    }
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault(); /* Formular nicht normal absenden */
    status.hidden = true;

    /* Alle Felder prüfen, zum ersten fehlerhaften springen */
    let firstInvalid = null;
    required.forEach(function (name) {
      if (!validateField(name) && !firstInvalid) firstInvalid = form.elements[name];
    });
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    /* Mail zusammenbauen und Mailprogramm öffnen */
    const name = form.elements.name.value.trim();
    const email = form.elements.email.value.trim();
    const company = form.elements.company.value.trim();
    const message = form.elements.message.value.trim();

    const subject = "Request from " + name + (company ? " (" + company + ")" : "");
    const body = message + "\n\n—\n" + name + "\n" + email + (company ? "\n" + company : "");

    window.location.href = "mailto:ruhige.dept@gmail.com" +
      "?subject=" + encodeURIComponent(subject) +
      "&body=" + encodeURIComponent(body);

    status.textContent = "Thanks! Your email app should open now – just hit send.";
    status.hidden = false;
    form.reset();
  });
}
