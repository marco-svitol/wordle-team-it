window.TeamBoard = (() => {
  "use strict";
  const art = {
    "nonna-papera": "Nonna Papera", torta: "Compleanno", regalo: "Regalo", cuore: "Cuore",
    fiori: "Fiori", trofeo: "Trofeo", albero: "Natale", megafono: "Avviso",
  };
  const labels = { active: "Attivi", scheduled: "Programmati", expired: "Scaduti" };
  const today = () => PuzzleCalendar.puzzleId(Date.now());
  const format = date => date.split("-").reverse().join("/");
  const picture = name => "images/" + (Object.hasOwn(art, name) ? name : "megafono") + ".svg";
  const post = (api, team, data) => api("/teams/" + encodeURIComponent(team.id) + "/announcements", "POST", data);

  function node(tag, text, className) {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    if (className) el.className = className;
    return el;
  }

  function button(label, click, style) {
    const el = node("button", label, style);
    el.type = "button";
    el.onclick = click;
    return el;
  }

  function modal(style, label) {
    const dialog = node("dialog", "", style);
    dialog.setAttribute("aria-label", label);
    dialog.addEventListener("keydown", event => event.stopPropagation());
    dialog.addEventListener("close", () => dialog.remove(), { once: true });
    document.body.append(dialog);
    return dialog;
  }

  // The editor previews the same card without sending a read receipt or reaction.
  function card(team, item, api) {
    const dialog = modal("announcement team-card", item.title);
    const image = node("img");
    image.src = picture(item.image);
    image.alt = "";
    const title = node("h2", item.message);
    title.append(node("strong", item.title));
    const react = item.reaction && !item.reacted;
    const close = button("×", () => dialog.close(), "card-close");
    close.setAttribute("aria-label", react ? "Chiudi senza reagire" : "Chiudi annuncio");
    const error = node("p");
    error.setAttribute("role", "alert");
    const primary = button(react ? "♥ " + item.button : item.reacted ? "Chiudi" : item.button, async () => {
      if (!api || !react) return dialog.close();
      primary.disabled = close.disabled = true;
      try {
        const result = await post(api, team, { action: "react", id: item.id });
        Object.assign(item, { seen: true, reacted: true, count: result.count });
        dialog.close();
      } catch {
        error.textContent = "Reazione non inviata. Riprova o chiudi.";
        primary.disabled = close.disabled = false;
      }
    });
    primary.autofocus = true;
    dialog.oncancel = event => { if (primary.disabled) event.preventDefault(); };
    dialog.append(close, image, title, primary, node("small", "Dalla squadra " + team.name), error);
    dialog.showModal();
    return new Promise(resolve => {
      dialog.onclose = () => {
        if (api && !item.seen) {
          item.seen = true;
          post(api, team, { action: "seen", id: item.id }).catch(() => { item.seen = false; });
        }
        resolve();
      };
    });
  }

  async function unread(team, api) {
    for (const item of team.announcements) {
      if (item.status === "active" && !item.seen && item.end >= today()) await card(team, item, api);
    }
  }

  function open(team, api) {
    const dialog = modal("board", "Bacheca di " + team.name);
    const heading = node("h2", "Bacheca");
    const header = node("header");
    const name = node("div");
    name.append(node("small", team.name), heading);
    const close = button("×", () => dialog.close(), "quiet");
    close.setAttribute("aria-label", "Chiudi bacheca");
    header.append(name, close);
    const main = node("section");
    const error = node("p", "", "board-error");
    error.setAttribute("role", "alert");
    dialog.append(header, main, error);

    function screen(title) {
      heading.textContent = title;
      main.replaceChildren();
      error.textContent = "";
      dialog.scrollTop = 0;
    }

    async function save(data, trigger) {
      trigger.disabled = true;
      error.textContent = "";
      try {
        await post(api, team, data);
        const result = await api("/teams");
        const current = result.teams.find(t => t.id === team.id);
        if (!current) return dialog.close();
        Object.assign(team, current);
        list();
      } catch (e) {
        error.textContent = ({
          forbidden: "Non hai più i permessi. Riapri la squadra.",
          announcement_changed: "Annuncio già modificato. Riapri la squadra.",
          board_full: "Bacheca piena. Elimina un vecchio annuncio.",
          invalid_announcement: "Controlla i testi e le date.",
        })[e.message] || "Impossibile confermare il salvataggio. Riapri la squadra prima di riprovare.";
        error.scrollIntoView({ block: "nearest" });
      } finally { trigger.disabled = false; }
    }

    function list() {
      screen("Bacheca");
      if (team.owner) main.append(button("+ Crea nuovo annuncio", () => edit(), "new-notice"));
      const active = team.announcements.filter(n => n.status === "active" && n.end >= today());
      if (!active.length) main.append(node("p", "Nessun annuncio attivo."));
      for (const [status, label] of Object.entries(labels)) {
        const items = status === "active" ? active : team.announcements.filter(n => n.status === status);
        if (!items.length || (!team.owner && status !== "active")) continue;
        const group = node(status === "expired" ? "details" : "section");
        group.append(node(status === "expired" ? "summary" : "h3", label));
        for (const item of items) {
          const row = node("article");
          const image = node("img");
          image.src = picture(item.image);
          image.alt = "";
          const body = node("div");
          const dates = status === "active" ? "Fino al " + format(item.end) : format(item.start) + " – " + format(item.end);
          body.append(node("b", item.title), node("small", dates));
          if (item.reaction) body.append(node("span", "♥ " + item.count + (item.reacted ? " · Hai reagito" : ""), "total"));
          const actions = node("div", "", "board-actions");
          actions.append(button(status === "active" ? "Apri" : "Anteprima", async () => {
            await card(team, item, status === "active" ? api : null);
            list();
          }, "quiet"));
          if (team.owner) {
            actions.append(button("Modifica", () => edit(item), "quiet"),
              button("Elimina", event => {
                if (confirm("Eliminare «" + item.title + "» dalla bacheca?"))
                  save({ action: "delete", id: item.id, version: item.version }, event.currentTarget);
              }, "quiet danger"));
          }
          row.append(image, body, actions);
          group.append(row);
        }
        main.append(group);
      }
    }

    function edit(item) {
      screen(item ? "Modifica annuncio" : "Nuovo annuncio");
      const form = node("form");
      form.innerHTML = `
        <fieldset><legend>Illustrazione</legend><div class="gallery"></div></fieldset>
        <label>Messaggio <output></output><textarea name="message" rows="2" maxlength="150" required></textarea></label>
        <label>Titolo in evidenza<input name="title" maxlength="60" required></label>
        <label>Testo del pulsante<input name="button" maxlength="32" required></label>
        <label class="check"><input type="checkbox" name="reaction"> Il pulsante invia un cuore</label>
        <label class="check"><input type="checkbox" name="scheduled"> Programma la pubblicazione</label>
        <div class="dates"><label>Dal<input name="start" type="date"></label>
          <label>Fino al (incluso)<input name="end" type="date" required></label></div>
        <small>Ora italiana · Solo i membri della squadra</small>
        <div class="board-actions"><button type="button" class="quiet preview">Anteprima</button>
          <button type="submit">Pubblica</button></div>`;
      const fields = form.elements;
      for (const [id, label] of Object.entries(art)) {
        const choice = node("label");
        const radio = node("input");
        radio.type = "radio";
        radio.name = "image";
        radio.value = id;
        const image = node("img");
        image.src = picture(id);
        image.alt = label;
        choice.title = label;
        choice.append(radio, image);
        form.querySelector(".gallery").append(choice);
      }
      const date = today();
      fields.image.value = item?.image || "cuore";
      fields.message.value = item?.message || "";
      fields.title.value = item?.title || "";
      fields.button.value = item?.button || "Chiudi";
      fields.reaction.checked = item?.reaction || false;
      fields.scheduled.checked = Boolean(item && item.start > date);
      fields.start.min = date;
      fields.start.value = fields.scheduled.checked ? item.start : date;
      fields.end.value = item && item.end >= date ? item.end : PuzzleCalendar.idAt(PuzzleCalendar.index(date) + 6);
      if (item) form.querySelector("[type=submit]").textContent = "Salva";
      function update() {
        fields.start.disabled = !fields.scheduled.checked;
        fields.start.required = fields.scheduled.checked;
        fields.start.parentElement.hidden = fields.start.disabled;
        fields.end.min = fields.start.disabled ? date : fields.start.value;
        form.querySelector("output").value = fields.message.value.length + "/150";
        for (const key of ["message", "title", "button"]) {
          fields[key].setCustomValidity(fields[key].value.trim() ? "" : "Inserisci un testo.");
        }
      }
      function values() {
        return { image: fields.image.value, message: fields.message.value.trim(), title: fields.title.value.trim(),
          button: fields.button.value.trim(), reaction: fields.reaction.checked,
          start: fields.scheduled.checked ? fields.start.value : null, end: fields.end.value };
      }
      fields.reaction.onchange = () => {
        if (fields.reaction.checked && fields.button.value === "Chiudi") fields.button.value = "Mi piace";
        else if (!fields.reaction.checked && fields.button.value === "Mi piace") fields.button.value = "Chiudi";
      };
      form.oninput = update;
      form.querySelector(".preview").onclick = () => {
        update();
        if (form.reportValidity()) card(team, values(), null);
      };
      form.onsubmit = event => {
        event.preventDefault();
        save({ ...values(), action: item ? "edit" : "create", id: item?.id, version: item?.version }, event.submitter || form.querySelector("[type=submit]"));
      };
      main.append(button("← Bacheca", list, "quiet"));
      if (!item) main.append(button("Modello Nonna Papera", () => {
        fields.image.value = "nonna-papera";
        fields.title.value = "Nonna Papera!";
        fields.message.value = "Auguri di pronta guarigione a…";
        fields.button.value = "Un abbraccio!";
        fields.reaction.checked = true;
        update();
      }, "quiet"));
      main.append(form);
      update();
    }
    list();
    dialog.showModal();
  }

  return { open, unread };
})();
