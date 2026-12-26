"use strict";
const $ = (id) => document.getElementById(id);
const grid = $("grid"), status = $("status"), search = $("search"), category = $("category");
const imagePattern = /^previews\/[a-z0-9-]+\.(?:jpg|jpeg|png|webp)$/i;
const designPattern = /^designs\/[a-z0-9-]+\.warrior$/i;
const normalize = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
let designs = [];
function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content) node.textContent = content;
  return node;
}
function message(title, description) {
  status.replaceChildren(element("h3", "", title), element("p", "", description));
  status.hidden = false;
}
function render() {
  const query = normalize(search.value.trim());
  const result = designs.filter((d) => (!category.value || d.category === category.value) &&
    normalize([d.name, d.category, d.description].join(" ")).includes(query));
  $("count").textContent = result.length + (result.length === 1 ? " diseño" : " diseños");
  grid.replaceChildren();
  if (!result.length) {
    message(designs.length ? "No encontramos coincidencias" : "Todavía no hay diseños publicados",
      designs.length ? "Prueba con otra búsqueda o categoría." : "Los nuevos diseños aparecerán aquí cuando estén disponibles.");
    return;
  }
  status.hidden = true;
  const cards = document.createDocumentFragment();
  for (const d of result) {
    const card = element("article", "card");
    const img = element("img", "preview");
    img.src = d.preview;
    img.alt = "Vista del escritorio: " + d.name;
    img.loading = "lazy";
    img.decoding = "async";
    const content = element("div", "card-content");
    content.append(element("div", "meta", d.category || "Diseño"), element("h3", "", d.name));
    if (d.description) content.append(element("p", "", d.description));
    const link = element("a", "download", "Descargar diseño");
    link.href = d.download;
    link.download = d.download.split("/").pop();
    link.setAttribute("aria-label", "Descargar diseño " + d.name);
    content.append(link); card.append(img, content); cards.append(card);
  }
  grid.append(cards);
}
function loadSocials(socials) {
  for (const [key, label, host] of [["instagram", "Instagram", "instagram.com"], ["tiktok", "TikTok", "tiktok.com"], ["github", "GitHub", "github.com"]]) {
    try {
      const url = new URL(socials?.[key]);
      if (url.protocol !== "https:" || url.username || url.password ||
          (url.hostname !== host && url.hostname !== "www." + host)) continue;
      const link = element("a", "", label);
      link.href = url.href; link.target = "_blank"; link.rel = "noopener noreferrer";
      $("socials").append(link);
    } catch {}
  }
}
async function init() {
  try {
    const response = await fetch("./catalog.json", { cache: "no-cache" });
    if (!response.ok) throw new Error("catalog unavailable");
    const data = await response.json();
    if (!Array.isArray(data.designs)) throw new Error("Invalid catalog");
    designs = data.designs.filter(d => d && typeof d.name === "string" && d.name.trim() &&
      typeof d.category === "string" && typeof d.preview === "string" && imagePattern.test(d.preview) &&
      typeof d.download === "string" && designPattern.test(d.download));
    for (const name of [...new Set(designs.map(d => d.category).filter(Boolean))].sort()) {
      const option = element("option", "", name);
      option.value = name; category.append(option);
    }
    loadSocials(data.socials);
    render();
    search.addEventListener("input", render);
    category.addEventListener("change", render);
  } catch {
    $("count").textContent = "";
    message("No se pudo cargar el catálogo", "Abre la página desde un servidor web y vuelve a intentarlo.");
  }
}
init();
