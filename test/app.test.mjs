import { once } from "node:events";
import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { createApp } from "../server.mjs";
let app, base;
before(async () => {
  app = createApp().listen(0, "127.0.0.1");
  await once(app, "listening");
  base = `http://127.0.0.1:${app.address().port}`;
});
after(async () => {
  await new Promise((resolve, reject) => app.close(error => error ? reject(error) : resolve()));
});

test("homepage exposes a fictional-data badge and loads the local entry point", async () => {
  const res = await fetch(base);
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type"), /^text\/html/);
  const html = await res.text();
  assert.match(html, /FICTIONAL DATA DEMO/);
  assert.match(html, /id="catalog"/);
  const script = await fetch(base + "/app.js");
  assert.equal(script.status, 200);
  assert.match(await script.text(), /\/api\/compare/);
});

test("catalog discloses sample counts without including the review text", async () => {
  const products = await (await fetch(base + "/api/catalog")).json();
  assert.equal(products.length, 4);
  assert.equal(products[0].reviewCount, 3);
  assert.equal(products[0].reviews, undefined);
});

test("selected specs and summaries preserve order; each claim has same-product evidence", async () => {
  const response = await fetch(base + "/api/compare?id=halo&id=drift");
  assert.equal(response.status, 200);
  const { products, notes } = await response.json();
  assert.deepEqual(products.map(p => p.name), ["Halo Quiet", "Drift Air"]);
  assert.equal(products[0].battery, 28);
  assert.match(notes.method, /^Rule-based/);
  assert.match(notes.scope, /Fictional/);
  assert.deepEqual(products[0].summary.pros[0].citations, ["halo-r1", "halo-r2"]);
  for (const product of products) {
    for (const [group, sentiment] of [["pros", "positive"], ["cons", "negative"]]) {
      for (const claim of product.summary[group]) {
        assert.ok(claim.citations.length);
        assert.deepEqual(claim.citations, product.reviews.filter(review => review[sentiment].includes(claim.key)).map(review => review.id));
      }
    }
  }
});

test("mixes positive and negative evidence without collapsing contested themes", async () => {
  const { products: [pixel] } = await (await fetch(base + "/api/compare?id=pixel&id=halo&id=drift")).json();
  assert.deepEqual(pixel.summary.pros.find(c => c.key === "calls").citations, ["pixel-r3"]);
  assert.deepEqual(pixel.summary.cons.find(c => c.key === "calls").citations, ["pixel-r2"]);
});

test("invalid comparisons return actionable validation errors", async () => {
  for (const query of ["", "?id=drift", "?id=drift&id=drift", "?id=drift&id=halo&id=orbit&id=pixel", "?id=drift&id=none"]) {
    const response = await fetch(base + "/api/compare" + query);
    assert.equal(response.status, 400);
    assert.ok((await response.json()).error);
  }
});

test("server rejects unsupported methods and does not expose source files", async () => {
  assert.equal((await fetch(base + "/api/catalog", { method: "POST" })).status, 405);
  assert.equal((await fetch(base + "/catalog.mjs")).status, 404);
});
