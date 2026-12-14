// Vitrine da campanha em formato de perfil do Instagram. Lê window.VITRINE (dados.js, gerado por
// `npm run vitrine`). Abas: publicações (grelha), stories (por dia) e calendário. Sem dependências.
(() => {
  const D = window.VITRINE;
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const ROTULO = { feed: "Post", carrossel: "Carrossel", story: "Story" };
  const ICONE_PAUSA = '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
  const ICONE_PLAY = '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg>';
  const ICONE_CARROSSEL = '<svg viewBox="0 0 24 24"><rect x="7" y="7" width="13" height="13" rx="2"/><path d="M4 16V5a1 1 0 0 1 1-1h11"/></svg>';

  // Dados derivados: cada publicação conhece o seu dia.
  const todas = D.dias.flatMap((d) => d.pubs.map((p) => ({ ...p, dia: d })));
  const posts = todas.filter((p) => p.formato !== "story");
  const stories = todas.filter((p) => p.formato === "story");
  const dataCompleta = (p) => `${p.dia.semana}, ${p.dia.titulo}${p.hora ? ` · ${p.hora}` : ""}`;

  // Perfil
  document.title = `${D.campanha.nome} · ${D.perfil.nome}`;
  $("#utilizador").textContent = D.perfil.utilizador;
  $("#nome").textContent = D.perfil.nome;
  $("#campanha").textContent = `${D.campanha.nome} · ${D.campanha.periodo}`;
  if (D.aviso) { $("#aviso").textContent = D.aviso; $("#aviso").hidden = false; }
  const ecras = stories.reduce((s, p) => s + p.paginas.length, 0);
  $("#numeros").innerHTML = [[posts.length, "publicações"], [ecras, "stories"], [D.dias.length, "dias"]]
    .map(([n, r]) => `<li><b>${n}</b> ${r}</li>`).join("");

  // Destaques: um por dia de Stories.
  $("#destaques").innerHTML = stories
    .map((p, i) => `<button type="button" class="destaque" data-story="${i}" aria-label="Stories de ${esc(p.dia.titulo)}">
      <span class="destaque__aro"><img src="${p.paginas[0]}" alt="" loading="lazy"></span>
      <span>${esc(p.dia.dia)} ${esc(p.dia.mesCurto)}</span>
    </button>`).join("");

  // Grelhas
  const tile = (p, i, tipo) => `<button type="button" class="tile" data-${tipo}="${i}" aria-label="${esc(p.titulo)} — ${esc(dataCompleta(p))}">
      <img src="${p.paginas[0]}" alt="" loading="lazy">
      ${p.formato === "carrossel" ? `<span class="tile__tipo" aria-hidden="true">${ICONE_CARROSSEL}</span>` : ""}
      <span class="tile__data">${esc(p.dia.dia)} ${esc(p.dia.mesCurto)}</span>
      <span class="tile__sobre"><strong>${esc(p.titulo)}</strong><span>${esc(p.dia.semana)}${p.hora ? ` · ${esc(p.hora)}` : ""}${p.paginas.length > 1 ? ` · ${p.paginas.length} ${p.formato === "story" ? "ecrãs" : "slides"}` : ""}</span></span>
    </button>`;
  $("#grelha").innerHTML = posts.map((p, i) => tile(p, i, "post")).join("");
  $("#grelha-stories").innerHTML = stories.map((p, i) => tile(p, i, "story")).join("");

  // Calendário: dia a dia, post e stories lado a lado.
  $("#calendario").innerHTML = D.dias.map((d) => `<li id="d-${d.data}">
      <div class="cal__dia"><b>${esc(d.dia)}</b><span>${esc(d.mesCurto)}</span><span>${esc(d.semanaCurta)}</span></div>
      <div class="cal__pecas">${d.pubs.map((p) => {
        const story = p.formato === "story";
        const i = (story ? stories : posts).findIndex((x) => x.id === p.id);
        return `<button type="button" class="cal__peca cal__peca--${p.formato}" data-${story ? "story" : "post"}="${i}">
          <span class="cal__miniatura"><img src="${p.paginas[0]}" alt="" loading="lazy"></span>
          <span class="formato formato--${p.formato}">${ROTULO[p.formato]}${p.paginas.length > 1 ? ` · ${p.paginas.length}` : ""}</span>
          <strong>${esc(p.titulo)}</strong>
          ${p.hora ? `<span class="cal__hora">${esc(p.hora)}</span>` : ""}
        </button>`;
      }).join("")}</div>
    </li>`).join("");

  // Abas
  const abas = $$("[role=tab]");
  function abrirAba(id) {
    for (const a of abas) {
      const ativa = a.id === id;
      a.setAttribute("aria-selected", String(ativa));
      $("#" + a.getAttribute("aria-controls")).hidden = !ativa;
    }
  }
  abas.forEach((a) => a.addEventListener("click", () => { abrirAba(a.id); history.replaceState(null, "", "#" + a.id.replace("aba-", "")); }));

  // ───── Publicação em detalhe ─────
  const mPost = $("#modal-post");
  const faixa = $(".post__faixa", mPost);
  let atual = 0;
  function slideAtual() { return Math.round(faixa.scrollLeft / Math.max(1, faixa.clientWidth)); }
  function atualizarSlide() {
    const n = faixa.children.length, i = slideAtual();
    $(".seta--ant", mPost).hidden = i === 0;
    $(".seta--seg", mPost).hidden = i >= n - 1;
    $$(".post__pontos i", mPost).forEach((p, k) => p.classList.toggle("atual", k === i));
  }
  function mostrarPost(i) {
    atual = (i + posts.length) % posts.length;
    const p = posts[atual];
    faixa.innerHTML = p.paginas.map((src, k) => `<img src="${src}" alt="${esc(p.titulo)} — ${p.paginas.length > 1 ? `slide ${k + 1} de ${p.paginas.length}` : "imagem"}">`).join("");
    faixa.scrollLeft = 0;
    $(".post__pontos", mPost).innerHTML = p.paginas.length > 1 ? p.paginas.map(() => "<i></i>").join("") : "";
    $(".post__utilizador", mPost).textContent = D.perfil.utilizador;
    $(".post__formato", mPost).outerHTML = `<span class="post__formato formato formato--${p.formato}">${ROTULO[p.formato]}${p.paginas.length > 1 ? ` · ${p.paginas.length} slides` : ""}</span>`;
    $(".post__titulo", mPost).textContent = p.titulo;
    $(".post__data", mPost).textContent = dataCompleta(p);
    $(".post__legenda", mPost).innerHTML = p.legenda.length ? p.legenda.map((l) => `<p>${esc(l)}</p>`).join("") : `<p class="vazia">Sem legenda.</p>`;
    $(".post__posicao", mPost).textContent = `${atual + 1} de ${posts.length}`;
    history.replaceState(null, "", "#p=" + p.id);
    requestAnimationFrame(atualizarSlide);
  }
  function abrirPost(i) { mostrarPost(i); if (!mPost.open) mPost.showModal(); }
  faixa.addEventListener("scroll", () => requestAnimationFrame(atualizarSlide), { passive: true });
  $(".seta--ant", mPost).addEventListener("click", () => faixa.scrollTo({ left: (slideAtual() - 1) * faixa.clientWidth, behavior: "smooth" }));
  $(".seta--seg", mPost).addEventListener("click", () => faixa.scrollTo({ left: (slideAtual() + 1) * faixa.clientWidth, behavior: "smooth" }));
  $$("[data-post]", mPost).forEach((b) => b.addEventListener("click", () => mostrarPost(atual + Number(b.dataset.post))));

  // ───── Leitor de Stories (avança sozinho; toque nas laterais; passa ao dia seguinte) ─────
  const mStory = $("#modal-story");
  const DURACAO = 6000;
  let dia = 0, ecra = 0, inicio = 0, decorrido = 0, pausa = false, quadro = 0;
  const vistos = new Set();
  function desenharStory() {
    const p = stories[dia];
    vistos.add(dia);
    $(`.destaque[data-story="${dia}"]`)?.classList.add("visto");
    $(".leitor__img", mStory).src = p.paginas[ecra];
    $(".leitor__img", mStory).alt = `${p.titulo} — ecrã ${ecra + 1} de ${p.paginas.length}`;
    $(".leitor__utilizador", mStory).textContent = D.perfil.utilizador;
    $(".leitor__dia", mStory).textContent = `${p.dia.semanaCurta}, ${p.dia.dia} ${p.dia.mesCurto}`;
    $(".leitor__barras", mStory).innerHTML = p.paginas.map((_, k) => `<i style="--p:${k < ecra ? 100 : 0}%"></i>`).join("");
    history.replaceState(null, "", "#s=" + p.id);
    inicio = performance.now(); decorrido = 0;
  }
  function irStory(d) {
    const p = stories[dia];
    ecra += d;
    if (ecra >= p.paginas.length) { if (dia + 1 >= stories.length) return fecharStory(); dia++; ecra = 0; }
    else if (ecra < 0) { if (dia === 0) ecra = 0; else { dia--; ecra = stories[dia].paginas.length - 1; } }
    desenharStory();
  }
  function passo(agora) {
    if (!mStory.open) return;
    if (!pausa) {
      decorrido = agora - inicio;
      const barra = $$(".leitor__barras i", mStory)[ecra];
      if (barra) barra.style.setProperty("--p", `${Math.min(100, (decorrido / DURACAO) * 100)}%`);
      if (decorrido >= DURACAO) irStory(1);
    }
    quadro = requestAnimationFrame(passo);
  }
  function abrirStory(i) {
    dia = i; ecra = 0; pausa = false;
    $(".leitor__pausa", mStory).innerHTML = ICONE_PAUSA;
    desenharStory();
    if (!mStory.open) mStory.showModal();
    cancelAnimationFrame(quadro); quadro = requestAnimationFrame(passo);
  }
  function alternarPausa() {
    pausa = !pausa;
    if (!pausa) inicio = performance.now() - decorrido;
    $(".leitor__pausa", mStory).innerHTML = pausa ? ICONE_PLAY : ICONE_PAUSA;
    $(".leitor__pausa", mStory).setAttribute("aria-label", pausa ? "Continuar" : "Pausar");
  }
  function fecharStory() { mStory.close(); }
  $(".leitor__toque--ant", mStory).addEventListener("click", () => irStory(-1));
  $(".leitor__toque--seg", mStory).addEventListener("click", () => irStory(1));
  $(".leitor__pausa", mStory).addEventListener("click", alternarPausa);

  // ───── Abertura por clique, fecho, teclado e link direto ─────
  document.addEventListener("click", (e) => {
    const p = e.target.closest("[data-post]:not(dialog [data-post])");
    if (p) return abrirPost(Number(p.dataset.post));
    const s = e.target.closest("[data-story]");
    if (s) return abrirStory(Number(s.dataset.story));
  });
  for (const m of [mPost, mStory]) {
    $(".fechar", m).addEventListener("click", () => m.close());
    m.addEventListener("click", (e) => { if (e.target === m) m.close(); });
    m.addEventListener("close", () => { cancelAnimationFrame(quadro); history.replaceState(null, "", location.pathname); });
  }
  document.addEventListener("keydown", (e) => {
    if (mPost.open) {
      if (e.key === "ArrowRight") faixa.children.length > 1 && slideAtual() < faixa.children.length - 1 ? $(".seta--seg", mPost).click() : mostrarPost(atual + 1);
      if (e.key === "ArrowLeft") slideAtual() > 0 ? $(".seta--ant", mPost).click() : mostrarPost(atual - 1);
    } else if (mStory.open) {
      if (e.key === "ArrowRight") irStory(1);
      if (e.key === "ArrowLeft") irStory(-1);
      if (e.key === " ") { e.preventDefault(); alternarPausa(); }
    }
  });

  $("#partilhar").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(location.href.split("#")[0]); } catch { return; }
    const a = $("#aviso-copia"); a.hidden = false; setTimeout(() => (a.hidden = true), 1600);
  });

  // Link direto: #p=<id>, #s=<id>, #stories, #calendario
  const h = decodeURIComponent(location.hash.slice(1));
  if (h.startsWith("p=")) { const i = posts.findIndex((p) => p.id === h.slice(2)); if (i >= 0) abrirPost(i); }
  else if (h.startsWith("s=")) { const i = stories.findIndex((p) => p.id === h.slice(2)); if (i >= 0) { abrirAba("aba-stories"); abrirStory(i); } }
  else if (h === "stories" || h === "calendario") abrirAba("aba-" + h);
})();
