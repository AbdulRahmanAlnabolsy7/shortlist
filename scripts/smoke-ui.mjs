import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { createApp } from "../server.mjs";

const app = createApp().listen(0, "127.0.0.1");
await once(app, "listening");
const base = `http://127.0.0.1:${app.address().port}`;
const profile = await mkdtemp(join(tmpdir(), "shortlist-chromium-"));
const child = spawn(process.env.CHROMIUM || "chromium", [
  "--headless", "--no-sandbox", "--disable-dev-shm-usage", "--no-first-run",
  "--no-default-browser-check", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"
], {stdio: "ignore"});
let spawnError, ws;
child.on("error", error => { spawnError = error; });
let commandId = 0;
const pending = new Map();
function cdp(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++commandId;
    pending.set(id, {resolve, reject});
    ws.send(JSON.stringify({id, method, params}));
  });
}
async function evaluate(expression) {
  const result = await cdp("Runtime.evaluate", {expression, returnByValue: true});
  if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
  return result.result.value;
}
async function poll(fn, why) {
  for (let i = 0; i < 160; i++) {
    if (spawnError) throw spawnError;
    const result = await fn();
    if (result) return result;
    await delay(50);
  }
  throw new Error(`Timed out: ${why}`);
}
try {
  const port = await poll(async () => {
    try { return parseInt(await readFile(join(profile, "DevToolsActivePort"), "utf8"), 10); } catch { return null; }
  }, "Chromium start");
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  ws = new WebSocket(targets.find(target => target.type === "page").webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, {once: true});
    ws.addEventListener("error", reject, {once: true});
  });
  ws.addEventListener("message", ({data}) => {
    const {id, result, error} = JSON.parse(data);
    if (!id) return;
    const callback = pending.get(id);
    pending.delete(id);
    if (error) callback.reject(new Error(error.message));
    else callback.resolve(result);
  });
  await cdp("Page.enable");
  for (const [width, height] of [[1240, 960], [375, 812]]) {
    await cdp("Emulation.setDeviceMetricsOverride", {width, height, deviceScaleFactor: 1, mobile: width < 500});
    await cdp("Page.navigate", {url: base});
    await poll(() => evaluate("document.querySelectorAll('.card').length === 4"), "four catalog cards");
    assert.equal(await evaluate("document.querySelector('#compare').disabled"), true);
    await evaluate("document.querySelector('[value=drift]').click(); document.querySelector('[value=halo]').click();");
    assert.equal(await evaluate("document.querySelector('#compare').disabled"), false);
    await evaluate("document.querySelector('#compare').click()");
    await poll(() => evaluate("document.querySelectorAll('#reports article').length === 2"), "two review reports");
    assert.match(await evaluate("document.querySelector('#specs table').innerText"), /Drift Air.*Halo Quiet/s);
    await evaluate("document.querySelectorAll('#reports article')[1].querySelector('.cite').click()");
    assert.equal(await evaluate("document.querySelector('dialog').open"), true);
    assert.match(await evaluate("document.querySelector('#citation-text').textContent"), /train rumble/);
    await evaluate("document.querySelector('.dismiss').click()");
    await poll(() => evaluate("!document.querySelector('dialog').open"), "citation close");
    assert.equal(await evaluate("document.documentElement.scrollWidth <= innerWidth"), true);
    if (process.env.SCREENSHOT_DIR) {
      const screenshot = await cdp("Page.captureScreenshot", {format: "png"});
      await writeFile(join(process.env.SCREENSHOT_DIR, `shortlist-${width}.png`), Buffer.from(screenshot.data, "base64"));
    }
    console.log(`PASS ${width}×${height}: shortlist, spec table, evidence dialog, no page overflow`);
  }
} finally {
  ws?.close();
  child.kill();
  if (child.exitCode === null && !spawnError) await once(child, "exit");
  await new Promise(resolve => app.close(resolve));
  await rm(profile, {force: true, recursive: true, maxRetries: 4});
}
