const get = selector => document.querySelector(selector);
function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}

const usd = new Intl.NumberFormat("en-US", {style: "currency", currency: "USD", maximumFractionDigits: 0});
const icon = '<svg aria-hidden="true" viewBox="0 0 100 100" width="76" height="76" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round"><path d="M16 59V45a34 34 0 1 1 68 0v14"/><rect x="15" y="51" width="19" height="33" rx="7" fill="currentColor"/><rect x="66" y="51" width="19" height="33" rx="7" fill="currentColor"/></svg>';
const status = get("#status");
const compareButton = get("#compare");
const form = get("#picker");
const dialog = get("#citation");
let isBusy = false;

async function readJson(path) {
  const res = await fetch(path);
  const body = await res.json();
  if (!res.ok) throw new Error(body.error || "Could not load results.");
  return body;
}

function selections() {
  return [...form.querySelectorAll('input[name="product"]:checked')].map(input => input.value);
}

function updatePicker() {
  const count = selections().length;
  get("#selected").textContent = count === 3 ? "3 selected · limit reached" : `${count} selected`;
  compareButton.disabled = isBusy || count < 2;
  for (const input of form.querySelectorAll('input[name="product"]')) {
    input.disabled = isBusy || (count === 3 && !input.checked);
  }
}

function card(product) {
  const label = node("label", undefined, "card");
  const art = node("span", undefined, `card-art ${product.color}`);
  art.innerHTML = icon; // static SVG, not review or product data
  const pick = node("span", undefined, "card-pick");
  const input = node("input");
  input.type = "checkbox";
  input.name = "product";
  input.value = product.id;
  input.setAttribute("aria-label", `Compare ${product.name}`);
  pick.append(node("strong", usd.format(product.price)), input);
  label.append(art, node("span", product.badge, "card-badge"), node("span", product.name, "card-name"), node("span", product.tagline, "card-tagline"), pick);
  return label;
}

function specs(products) {
  const table = node("table");
  const head = table.createTHead().insertRow();
  for (const name of ["Spec", ...products.map(product => product.name)]) {
    const th = node("th", name);
    th.scope = "col";
    head.append(th);
  }
  const body = table.createTBody();
  const rows = [
    ["Sample price", p => usd.format(p.price)],
    ["Listed battery", p => `${p.battery} hr`],
    ["Headset weight", p => `${p.mass} g`],
    ["Active noise canceling", p => p.anc ? "Yes" : "No"]
  ];
  for (const [label, value] of rows) {
    const tr = body.insertRow();
    const th = node("th", label);
    th.scope = "row";
    tr.append(th, ...products.map(p => node("td", value(p))));
  }
  get("#specs").replaceChildren(table);
}

function citation(product, id, index) {
  const review = product.reviews.find(r => r.id === id);
  const button = node("button", `[${index + 1}]`, "cite");
  button.setAttribute("aria-label", `Open review ${index + 1} for ${product.name}: ${review.title}`);
  button.addEventListener("click", () => {
    get("#citation-title").textContent = review.title;
    get("#citation-text").textContent = review.quote;
    get("#citation-source").textContent = `${product.name} · Sample review ${index + 1}`;
    dialog.showModal();
  });
  return button;
}

function takeaways(product) {
  const section = node("article", undefined, "report");
  section.append(node("h3", product.name), node("p", `${product.reviewCount} synthetic reviews`));
  for (const [label, groups] of [["What people liked", product.summary.pros], ["Trade-offs", product.summary.cons]]) {
    section.append(node("h4", label));
    if (!groups.length) { section.append(node("p", "No mentions in this sample.")); continue; }
    const list = node("ul");
    for (const group of groups) {
      const item = node("li", `${group.label} · ${group.citations.length} ${group.citations.length === 1 ? "mention" : "mentions"}`);
      for (const id of group.citations) item.append(citation(product, id, product.reviews.findIndex(r => r.id === id)));
      list.append(item);
    }
    section.append(list);
  }
  return section;
}

form.addEventListener("change", updatePicker);
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (compareButton.disabled) return;
  const ids = selections();
  isBusy = true;
  updatePicker();
  status.textContent = "";
  try {
    const qs = new URLSearchParams(ids.map(id => ["id", id]));
    const result = await readJson(`/api/compare?${qs}`);
    specs(result.products);
    get("#reports").replaceChildren(...result.products.map(takeaways));
    get("#method").textContent = `${result.notes.method} ${result.notes.scope}`;
    get("#results").hidden = false;
    get("#results-title").focus();
  } catch (e) {
    status.textContent = e.message || "Comparison could not load. Please try again.";
  } finally {
    isBusy = false;
    updatePicker();
  }
});

try {
  const catalog = await readJson("/api/catalog");
  get("#catalog").replaceChildren(...catalog.map(card));
  updatePicker();
} catch {
  status.textContent = "The sample catalog couldn’t load. Please refresh and try again.";
}
