(() => {
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const celular = matchMedia("(max-width: 760px)").matches;
  const TOTAL = 528;
  const caminho = celular ? "assets/frames/mobile/f_" : "assets/frames/desktop/f_";

  /* ── Abertura: a rolagem toca o vídeo ── */
  const cine = document.querySelector(".cine");
  const canvas = cine.querySelector(".cine-canvas");
  const ctx = canvas.getContext("2d");
  const quadros = new Array(TOTAL);
  const momentos = [...cine.querySelectorAll(".momento")];
  const parciais = [...cine.querySelectorAll(".momento [data-de]")];
  let atual = 0, desenhado = -1, carregados = 0;

  const carregar = (i) => {
    if (quadros[i]) return quadros[i];
    const img = new Image();
    img.decoding = "async";
    img.src = caminho + String(i + 1).padStart(4, "0") + ".webp";
    img.onload = () => {
      carregados++;
      cine.style.setProperty("--carga", (carregados / TOTAL).toFixed(3));
      if (carregados === TOTAL) cine.classList.add("pronto");
      if (desenhado === -1 || Math.floor(atual) === i || Math.floor(atual) + 1 === i) desenhar(atual, true);
    };
    return (quadros[i] = img);
  };
  carregar(0);
  const fila = [];
  for (const passo of [16, 8, 4, 2, 1]) for (let i = 0; i < TOTAL; i += passo) if (!fila.includes(i)) fila.push(i);
  let k = 0;
  (function lote() { for (let n = 0; n < 6 && k < fila.length; n++) carregar(fila[k++]); if (k < fila.length) setTimeout(lote, 50); })();

  const pronto = (i) => quadros[i] && quadros[i].complete && quadros[i].naturalWidth;
  const proximo = (i) => { for (let d = 0; d < TOTAL; d++) { if (pronto(i - d)) return i - d; if (pronto(i + d)) return i + d; } return -1; };

  // no início (Kate desenhada à direita), aproxima e puxa a Kate para perto do centro;
  // depois que o estúdio aparece, volta ao quadro inteiro
  const enquadrar = () => {
    if (celular) return { z: 1, fx: 0.5 };
    const t = Math.min(1, Math.max(0, (atual / (TOTAL - 1) - 0.18) / 0.17));
    const s = t * t * (3 - 2 * t);
    return { z: 1.12 - 0.12 * s, fx: 0.66 - 0.16 * s };
  };
  const pintar = (img, a) => {
    const cw = canvas.width, ch = canvas.height, q = enquadrar();
    const e = Math.max(cw / img.naturalWidth, ch / img.naturalHeight) * q.z;
    const w = img.naturalWidth * e, h = img.naturalHeight * e;
    const x = Math.min(0, Math.max(cw - w, cw / 2 - w * q.fx));
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.globalAlpha = a;
    ctx.drawImage(img, x, (ch - h) / 2, w, h);
    ctx.globalAlpha = 1;
  };
  // desenha a posição fracionária: mistura o quadro atual com o próximo
  function desenhar(pos, forcar) {
    const base = Math.floor(pos), frac = pos - base;
    const chave = Math.round(pos * 8) / 8;
    if (chave === desenhado && !forcar) return;
    const j = proximo(base);
    if (j < 0) return;
    pintar(quadros[j], 1);
    if (frac > 0.06 && j === base && pronto(base + 1)) pintar(quadros[base + 1], frac);
    desenhado = chave;
  }
  const ajustar = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    desenhar(atual, true);
  };
  const progresso = () => {
    const r = cine.getBoundingClientRect();
    return Math.min(1, Math.max(0, -r.top / ((cine.offsetHeight - innerHeight) || 1)));
  };
  const dentro = (el, p) => p >= parseFloat(el.dataset.de) && p < parseFloat(el.dataset.ate) + (parseFloat(el.dataset.ate) >= 1 ? 1 : 0);

  const atualizarTexto = (p) => {
    momentos.forEach((m) => m.classList.toggle("ativo", dentro(m, p)));
    let ultimo = null;
    parciais.forEach((el) => { const on = dentro(el, p); el.classList.toggle("on", on); el.classList.remove("atual"); if (on && el.tagName === "SPAN") ultimo = el; });
    if (ultimo) ultimo.classList.add("atual");
    cine.classList.toggle("andou", p > 0.015);
    // escurece até o azul-marinho no fim do vídeo, para emendar com a próxima seção
    cine.style.setProperty("--fim", Math.max(0, (p - 0.94) / 0.06).toFixed(3));
  };

  (function quadro() {
    const p = progresso();
    const alvo = p * (TOTAL - 1);
    atual = reduzir ? alvo : atual + (alvo - atual) * 0.14;
    if (Math.abs(alvo - atual) < 0.02) atual = alvo;
    desenhar(Math.min(atual, TOTAL - 1));
    atualizarTexto(atual / (TOTAL - 1));
    requestAnimationFrame(quadro);
  })();
  addEventListener("resize", ajustar);
  ajustar();

  /* ── Topo, botão flutuante e revelar ── */
  const topo = document.querySelector(".topo");
  const whats = document.querySelector(".whats");
  const aoRolar = () => {
    topo.classList.toggle("rolou", scrollY > 40);
    whats.classList.toggle("visivel", scrollY > cine.offsetHeight - innerHeight * 0.5);
  };
  addEventListener("scroll", aoRolar, { passive: true });
  aoRolar();

  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); }
  }), { threshold: 0.15 });
  document.querySelectorAll(".revelar").forEach((el) => io.observe(el));
  document.querySelectorAll("[data-ano]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ── Mini Kate: troca de roupa conforme o nicho ── */
  const botoesLook = [...document.querySelectorAll(".looks-lista [data-look]")];
  const fotosLook = [...document.querySelectorAll(".looks-kate [data-look]")];
  if (botoesLook.length) {
    let auto = null, idx = -1, parado = false;
    const mostrar = (nome) => {
      fotosLook.forEach((f) => f.classList.toggle("on", f.dataset.look === nome));
      botoesLook.forEach((b) => b.classList.toggle("on", b.dataset.look === nome));
    };
    const girar = () => { if (!parado) { idx = (idx + 1) % botoesLook.length; mostrar(botoesLook[idx].dataset.look); } };
    botoesLook.forEach((b, i) => {
      const ir = () => { parado = true; idx = i; mostrar(b.dataset.look); };
      b.addEventListener("mouseenter", ir); b.addEventListener("focus", ir); b.addEventListener("click", ir);
    });
    document.querySelector(".looks-lista").addEventListener("mouseleave", () => { parado = false; });
    if (!reduzir) new IntersectionObserver(([e]) => {
      clearInterval(auto); if (e.isIntersecting) { girar(); auto = setInterval(girar, 2200); }
    }, { threshold: 0.4 }).observe(document.querySelector(".secao--looks"));
  }

  /* ── FAQ: uma pergunta aberta por vez ── */
  document.querySelectorAll(".faq details").forEach((d) => d.addEventListener("toggle", () => {
    if (d.open) document.querySelectorAll(".faq details[open]").forEach((o) => { if (o !== d) o.open = false; });
  }));

  /* ── Meta Pixel: "Contact" em qualquer clique para o WhatsApp ── */
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest('a[href*="wa.link"],a[href*="wa.me"]');
    if (a && window.fbq) fbq("track", "Contact");
  });
})();
