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
  toggle.setAttribute("aria-label", "Vista agente");
  toggle.setAttribute("aria-pressed", "false");
  toggle.setAttribute("aria-controls", pane.id);
  toggle.title = "Vista agente";
  toggle.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18"/></svg><span>Vista agente</span>';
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
    const rail = make("div", "", "agent-terminal__rail");
    rail.append(make("span", "● ● ●", "agent-terminal__lights"), make("span", "MODO AGENTE / TERMINAL"));
    const close = make("button", "Salir", "agent-view__back");
    close.type = "button";
    close.setAttribute("aria-label", "Volver a la web");
    close.addEventListener("click", () => { setMode(false); toggle.focus({preventScroll:true}); });
    rail.append(close);
    const input = make("p", "", "agent-terminal__prompt");
    input.append(make("span", "$ ", "agent-terminal__dollar"), make("span", "inspect " + new URL(sourceUrl).host + new URL(sourceUrl).pathname));
    const note = make("p", "Demo de lo que se puede extraer de esta página. Cada agente puede leerla de forma distinta.", "agent-view__note");
    const controls = make("div", "", "agent-terminal__commands");
    controls.setAttribute("role", "group");
    controls.setAttribute("aria-label", "Comandos de lectura");
    head.append(rail, input, note, controls);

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
    const identity = [];
    const nested = entry => {
      if (Array.isArray(entry)) return entry.forEach(nested);
      if (!entry || typeof entry !== "object") return;
      if ([entry["@type"]].flat().includes("Person")) identity.push(entry);
      nested(entry["@graph"]);
      nested(entry.mainEntity);
      nested(entry.author);
      nested(entry.publisher);
    };
    blocks.forEach(block => { try { nested(JSON.parse(block)); } catch {} });
    const person = identity.slice().sort((a,b) => Number(Boolean(b.jobTitle)) - Number(Boolean(a.jobTitle)))[0];
    const h1 = flow.querySelector("h1");
    const extractName = typeof person?.name === "string" ? person.name : null;
    const job = typeof person?.jobTitle === "string" ? person.jobTitle : null;
    const org = typeof person?.worksFor?.name === "string" ? person.worksFor.name : null;
    const profile = make("section", "", "agent-terminal__panel agent-terminal__profile");
    const raw = make("section", "", "agent-terminal__panel agent-view__data");
    flow.classList.add("agent-terminal__panel");

    const panelTitle = (command, annotation) => {
      const row = make("p", "", "agent-terminal__line");
      row.append(make("span", "$ ", "agent-terminal__dollar"), make("strong", command), make("small", annotation));
      return row;
    };
    profile.append(panelTitle("inspect", "HTML + JSON-LD"));
    const sections = make("div", "", "agent-terminal__grid");
    profile.append(sections);
    const primary = make("div", "", "agent-terminal__box");
    primary.append(make("h2", extractName ? "Entidad · Persona" : "Página · Encabezado"));
    const fields = make("dl");
    primary.append(fields);
    sections.append(primary);
    const nav = make("div", "", "agent-terminal__box");
    nav.append(make("h2", "Rutas detectadas"));
    const links = make("ul");
    nav.append(links);
    sections.append(nav);
    const pairs = [
      [extractName ? "Nombre" : "Título", extractName || h1?.textContent?.trim(), extractName ? "JSON-LD" : "HTML · h1", extractName ? "schema" : "text"],
      ["Cargo", job, "JSON-LD", "schema"],
      ["Organización", org, "JSON-LD", "schema"],
    ];
    pairs.forEach(([label,value,origin,target]) => {
      fields.append(make("dt", label));
      const dd = make("dd");
      dd.append(make("span", value || "No encontrado", value ? "" : "agent-terminal__missing"));
      if (value) {
        const provenance = make("button", origin, "agent-terminal__origin");
        provenance.type = "button";
        provenance.setAttribute("aria-label", "Ver origen de " + label.toLowerCase() + ": " + origin);
        provenance.addEventListener("click", () => select(target, true));
        dd.append(provenance);
      }
      fields.append(dd);
    });
    const curated = new Set(["/charlas","/ideas","/contacto","/sobre-mi","/podcast"]);
    for (const anchor of document.querySelectorAll(".site-header .nav a")) {
      const link = new URL(anchor.href);
      const path = link.pathname.replace(/\.html$/,"").replace(/\/$/,"");
      if (link.origin !== location.origin || !curated.delete(path)) continue;
      const li = make("li");
      const dest = make("a", anchor.textContent.trim());
      dest.href = link.href;
      dest.append(make("code", path));
      li.append(dest); links.append(li);
    }
    const ext = [person?.sameAs].flat().filter(x => typeof x === "string");
    const realSources = ext.map(x => { try { return new URL(x); } catch { return null; } })
      .filter(x => x && ["http:","https:"].includes(x.protocol) && x.origin !== location.origin).slice(0,5);
    if (realSources.length) {
      const sources = make("div", "", "agent-terminal__box agent-terminal__sources");
      sources.append(make("h2","Referencias externas · JSON-LD"));
      const list = make("ul");
      for (const ref of realSources) {
        const a = make("a", ref.hostname.replace(/^www\./,"") + ref.pathname + " ↗");
        a.href = ref.href;
        const li = make("li"); li.append(a); list.append(li);
      }
      sources.append(list); sections.append(sources);
    }
    flow.prepend(panelTitle("read", "Texto extraído del HTML"));
    raw.append(panelTitle("schema", "Datos estructurados de esta página"));
    if (!blocks.length) raw.append(make("p","No se encontraron datos JSON-LD en esta página."));
    for (const block of blocks) {
      const pre = make("pre");
      pre.append(make("code", block));
      raw.append(pre);
    }
    const panels = {inspect: profile, text: flow, schema: raw};
    const commands = [];
    function select(key, focus = false) {
      Object.entries(panels).forEach(([name,panel]) => { panel.hidden = name !== key; });
      commands.forEach(([name,button]) => button.setAttribute("aria-pressed", String(name === key)));
      if (focus) panels[key].focus({preventScroll:true});
    }
    [["inspect","inspect","Ficha"],["text","read","Texto"],["schema","schema","JSON-LD"]].forEach(([key,cmd,label]) => {
      const btn = make("button");
      btn.type = "button";
      btn.append(make("span",cmd),make("small",label));
      panels[key].id = "agente-panel-" + key;
      panels[key].tabIndex = -1;
      btn.setAttribute("aria-controls",panels[key].id);
      btn.addEventListener("click", () => select(key));
      commands.push([key,btn]);
      controls.append(btn);
    });
    pane.append(head, profile, flow, raw);
    function followAnchor() {
      if (location.hash.startsWith("#agente-") && document.getElementById(hashTarget(location.hash.slice(1)))?.closest(".agent-view__flow")) select("text");
    }
    window.addEventListener("hashchange", followAnchor);
    select(existingHash ? "text" : "inspect");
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
