// Deterministic frame capture over the Chrome DevTools Protocol (no npm deps; Node ≥ 22 global WebSocket)
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
const [, , url, outDir, fps = "30", dur = "20", only = ""] = process.argv;
mkdirSync(outDir, { recursive: true });
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--remote-debugging-port=9333", "--window-size=1920,1080", "--user-data-dir=" + outDir + "/../chrome-prof", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws; for (let i = 0; i < 50; i++) { try { const list = await (await fetch("http://127.0.0.1:9333/json")).json(); const p = list.find((x) => x.type === "page"); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); break; } } catch {} await sleep(200); }
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send("Emulation.setDeviceMetricsOverride", { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send("Page.enable"); await send("Page.navigate", { url }); await sleep(2500);
await send("Runtime.evaluate", { expression: "window.ready", awaitPromise: true });
const frames = only ? only.split(",").map((s) => Math.round(Number(s) * Number(fps))) : [...Array(Math.round(Number(fps) * Number(dur))).keys()];
for (const f of frames) {
  await send("Runtime.evaluate", { expression: `render(${f / Number(fps)})` });
  const r = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(`${outDir}/f${String(f).padStart(4, "0")}.png`, Buffer.from(r.result.data, "base64"));
}
ws.close(); chrome.kill(); console.log("frames", frames.length);
