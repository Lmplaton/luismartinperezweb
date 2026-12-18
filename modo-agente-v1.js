/* Vista de agente: una lectura de este HTML, no una emulación de un producto. */
(() => {
  const root = document.documentElement;
  const theme = document.querySelector(".site-header .theme-toggle");
  const main = document.querySelector("main");
  if (!theme || !main) return;

  const key = "lmp.agent-view";
  const pane = document.createElement("main");
  pane.id = "vista-de-agente";
  pane.className = "agent-view";
  pane.hidden = true;
  pane.tabIndex = -1;
  pane.setAttribute("aria-label", "Vista de agente");

  const toggle = document.createElement("button");
  toggle.className = "agent-toggle";
  toggle.type = "button";
  toggle.setAttribute("aria-label", "Modo agente");
  toggle.setAttribute("aria-pressed", "false");
  toggle.setAttribute("aria-controls", pane.id);
  toggle.title = "Modo agente";
  toggle.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18"/></svg><span>Agente</span>';
  if (theme.parentElement.classList.contains("bar")) {
    const group = document.createElement("div");
    group.className = "agent-control-group";
    theme.before(group);
    group.append(theme, toggle);
  } else theme.after(toggle);
  main.after(pane);

  const make = (name, value, cls) => {
    const node = document.createElement(name);
    if (value) node.textContent = value;
    if (cls) node.className = cls;
    return node;
  };
  const existingHash = location.hash;
  const hashTarget = (id) => {
    try { return decodeURIComponent(id); } catch { return id; }
  };
  const sourceUrl = document.querySelector('link[rel="canonical"]')?.href
    || location.origin + location.pathname;
  const jump = main.id ? document.querySelector('a[href="#' + CSS.escape(main.id) + '"]') : null;
  const jumpHome = jump?.getAttribute("href");
  let active = false;
  let savedScroll = 0;

  function build() {
    const head = make("div", "", "agent-view__head");
    const label = make("p", "MODO AGENTE / DEMOSTRACIÓN", "agent-view__label");
    const title = make("p", "La misma página, sin la capa visual.", "agent-view__title");
    const note = make("p", "Esta vista extrae el contenido del HTML: texto, títulos y enlaces. Muchos agentes pueden leer estas señales; cada uno decide qué extrae y cómo lo interpreta.", "agent-view__note");
    const source = make("a", sourceUrl, "agent-view__source");
    source.href = sourceUrl;
    source.setAttribute("aria-label", "Abrir la página original");
    source.addEventListener("click", event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      setMode(false);
    });
    const close = make("button", "Volver a la web", "agent-view__back");
    close.type = "button";
    close.addEventListener("click", () => { setMode(false); toggle.focus({preventScroll:true}); });
    head.append(label, title, note, source, close);

    const flow = make("article", "", "agent-view__flow");
    const copy = main.cloneNode(true);
    copy.querySelectorAll("script,style,svg,iframe,canvas,video,audio,form,button,template,[hidden],[aria-hidden=true]").forEach(node => node.remove());
    copy.querySelectorAll("picture").forEach(pic => {
      const img = pic.querySelector("img");
      img ? pic.replaceWith(img) : pic.remove();
    });
    copy.querySelectorAll("h1 br").forEach(br => br.replaceWith(" "));
    copy.querySelectorAll("img").forEach(img => {
      const alt = img.getAttribute("alt")?.trim();
      alt ? img.replaceWith(make("small", "[Imagen: " + alt + "]")) : img.remove();
    });
    copy.querySelectorAll("*").forEach(node => {
      if (node.id) node.id = "agente-" + node.id;
      for (const attr of Array.from(node.attributes)) {
        if (!["id","href","datetime","lang","dir","colspan","rowspan","open"].includes(attr.name)) node.removeAttribute(attr.name);
      }
      if (node.tagName === "DETAILS") node.open = true;
      if (node.tagName === "A") {
        const href = node.getAttribute("href");
        if (!href) return;
        try {
          const url = new URL(href, location.href);
          if (!["https:","http:","mailto:","tel:"].includes(url.protocol)) node.removeAttribute("href");
          else if (href.startsWith("#")) {
            const id = hashTarget(href.slice(1));
            const anchor = Array.from(copy.querySelectorAll("[id]")).find(el => el.id === id || el.id === "agente-" + id);
            if (anchor) node.href = "#agente-" + encodeURIComponent(id);
          }
        } catch { node.removeAttribute("href"); }
      }
    });
    flow.append(...copy.childNodes);
    const blocks = Array.from(document.querySelectorAll('script[type="application/ld+json"]')).map(n => n.textContent.trim()).filter(Boolean);
    pane.append(head, flow);
    if (blocks.length) {
      const raw = make("details", "", "agent-view__data");
      const summary = make("summary", "Ver datos estructurados · JSON-LD");
      const explanation = make("p", "Estos datos están en el código original de la página. Sirven para identificar entidades y relacionarlas con otras fuentes.");
      raw.append(summary, explanation);
      for (const block of blocks) {
        const pre = make("pre");
        pre.append(make("code", block));
        raw.append(pre);
      }
      pane.append(raw);
    }
  }

  function setMode(value, initial = false) {
    if (active === value) return;
    if (value) {
      savedScroll = window.scrollY;
      if (!pane.firstChild) build();
    }
    active = value;
    root.classList.toggle("agent-view-on", value);
    main.toggleAttribute("inert", value);
    if (jump) jump.setAttribute("href", value ? "#" + pane.id : jumpHome);
    pane.hidden = !value;
    toggle.setAttribute("aria-pressed", String(value));
    try { sessionStorage.setItem(key, value ? "1" : "0"); } catch {}
    const url = new URL(location.href);
    if (!initial || !value) {
      if (value) url.searchParams.set("vista", "agente");
      else url.searchParams.delete("vista");
      url.hash = initial ? existingHash : "";
      history.replaceState(history.state, "", url);
    }
    if (!initial && value) pane.focus({preventScroll:true});
    if (!initial) window.scrollTo({top: value ? 0 : savedScroll, behavior:"instant"});
  }

  toggle.addEventListener("click", () => setMode(!active));
  const explicit = new URL(location.href).searchParams.get("vista");
  let prior = false;
  try { prior = sessionStorage.getItem(key) === "1"; } catch {}
  if (explicit === "agente" || (explicit === null && prior)) {
    setMode(true, true);
    if (existingHash) {
      const id = hashTarget(existingHash.slice(1));
      requestAnimationFrame(() => (document.getElementById("agente-" + id) || (id && pane.querySelector("#" + CSS.escape(id))))?.scrollIntoView());
    }
  }
})();
