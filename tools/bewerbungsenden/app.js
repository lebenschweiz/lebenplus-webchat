/* Lebenplus – Unterlagen prüfen lassen. Schickt das Formular an /api/unterlagen. */
(function () {
  "use strict";

  var MAX_FILES = 3;
  var MAX_FILE = 5 * 1024 * 1024;
  var MAX_TOTAL = 10 * 1024 * 1024;
  var EXT = /\.(pdf|docx?)$/i;

  var $ = function (id) { return document.getElementById(id); };
  var form = $("form"), input = $("files"), list = $("file-list"), drop = $("drop");
  var msg = $("msg"), send = $("send");
  var files = [];
  var configured = true;
  var inbox = "lebenschweizconsulting@gmail.com";

  // Name und E-Mail aus dem Konto vorbelegen.
  fetch("/api/unterlagen", { credentials: "same-origin" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (me) {
      if (!me) return;
      if (me.email && !$("email").value) $("email").value = me.email;
      if (me.name && !$("name").value) $("name").value = me.name;
      if (me.inbox) {
        inbox = me.inbox;
        $("inbox-link").textContent = inbox;
        $("inbox-link").href = "mailto:" + inbox;
      }
      if (me.enabled === false) {
        configured = false;
        show("info", "Der direkte Versand wird gerade eingerichtet. Bis dahin schick deine Unterlagen bitte per Mail an " + inbox + ".");
      }
    })
    .catch(function () {});

  function size(n) {
    return n < 1024 * 1024 ? Math.max(1, Math.round(n / 1024)) + " KB" : (n / 1024 / 1024).toFixed(1).replace(".", ",") + " MB";
  }

  function show(kind, text) {
    msg.className = "msg " + kind;
    msg.textContent = text;
    msg.hidden = !text;
  }

  function render() {
    list.textContent = "";
    files.forEach(function (f, i) {
      var li = document.createElement("li");
      var name = document.createElement("span");
      name.className = "fname";
      name.textContent = f.name;
      var s = document.createElement("span");
      s.className = "fsize";
      s.textContent = size(f.size);
      var rm = document.createElement("button");
      rm.type = "button";
      rm.setAttribute("aria-label", f.name + " entfernen");
      rm.textContent = "×";
      rm.addEventListener("click", function () {
        files.splice(i, 1);
        render();
      });
      li.append(name, s, rm);
      list.appendChild(li);
    });
  }

  function add(newFiles) {
    show("", "");
    var problems = [];
    Array.prototype.forEach.call(newFiles, function (f) {
      if (!EXT.test(f.name)) return problems.push("„" + f.name + "“: bitte nur PDF oder Word (DOC/DOCX).");
      if (f.size > MAX_FILE) return problems.push("„" + f.name + "“ ist grösser als 5 MB.");
      if (files.some(function (x) { return x.name === f.name && x.size === f.size; })) return;
      if (files.length >= MAX_FILES) return problems.push("Höchstens " + MAX_FILES + " Dateien auf einmal.");
      files.push(f);
    });
    var total = files.reduce(function (a, f) { return a + f.size; }, 0);
    if (total > MAX_TOTAL) {
      files.pop();
      problems.push("Die Dateien sind zusammen grösser als 10 MB.");
    }
    if (problems.length) show("error", problems.join(" "));
    render();
  }

  input.addEventListener("change", function () {
    add(input.files);
    input.value = "";
  });
  ["dragenter", "dragover"].forEach(function (t) {
    drop.addEventListener(t, function (e) { e.preventDefault(); drop.classList.add("over"); });
  });
  ["dragleave", "drop"].forEach(function (t) {
    drop.addEventListener(t, function () { drop.classList.remove("over"); });
  });
  drop.addEventListener("drop", function (e) {
    e.preventDefault();
    if (e.dataTransfer && e.dataTransfer.files) add(e.dataTransfer.files);
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!configured) {
      show("info", "Der direkte Versand wird gerade eingerichtet. Bitte schick deine Unterlagen per Mail an " + inbox + ".");
      return;
    }
    var name = $("name").value.trim(), email = $("email").value.trim();
    if (!name) return show("error", "Bitte gib deinen Namen an."), $("name").focus();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return show("error", "Bitte gib eine gültige E-Mail-Adresse an."), $("email").focus();
    if (!files.length) return show("error", "Bitte wähle mindestens eine Datei aus.");
    if (!$("consent").checked) return show("error", "Bitte bestätige die Einwilligung.");

    var data = new FormData(form);
    files.forEach(function (f) { data.append("files", f, f.name); });

    show("", "");
    send.disabled = true;
    send.innerHTML = '<span class="spin" aria-hidden="true"></span> Wird gesendet …';

    fetch("/api/unterlagen", { method: "POST", body: data, credentials: "same-origin" })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (body) { return { ok: r.ok, status: r.status, body: body }; });
      })
      .then(function (res) {
        if (!res.ok) {
          if (res.status === 401) {
            location.href = "/login?next=" + encodeURIComponent(location.pathname);
            return;
          }
          throw new Error(res.body.error || "Der Versand hat leider nicht geklappt.");
        }
        $("done-text").textContent = "Wir haben " + (files.length === 1 ? "deine Datei" : "deine " + files.length + " Dateien") + " erhalten.";
        $("view-form").hidden = true;
        $("view-done").hidden = false;
        window.scrollTo(0, 0);
      })
      .catch(function (err) {
        show("error", err.message || "Keine Verbindung. Bitte versuch es nochmal.");
      })
      .then(function () {
        send.disabled = false;
        send.textContent = "Unterlagen senden";
      });
  });

  $("again").addEventListener("click", function () {
    files = [];
    render();
    $("message").value = "";
    $("consent").checked = false;
    $("view-done").hidden = true;
    $("view-form").hidden = false;
  });
})();
