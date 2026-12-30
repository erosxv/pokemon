import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const code = readFileSync(new URL("../src-tauri/src/webviews/twitch.js", import.meta.url), "utf8");

// Página falsa da Twitch: só o que o script usa
function page(url, cfg, { live = false, vod = false, store = {}, now = 1e12, heap = 0 } = {}) {
  const u = new URL(url);
  const p = { clicks: [], went: null, reloaded: false, now, timers: [] };
  const storage = (o) => ({ getItem: (k) => o[k] ?? null, setItem: (k, v) => (o[k] = v), removeItem: (k) => delete o[k] });
  const video = live || vod ? { paused: false, readyState: 4, duration: live ? Infinity : 3600, muted: false } : null;
  const bonus = { closest: () => ({ click: () => p.clicks.push("bonus") }) };
  const claim = { textContent: "Resgatar agora", click: () => p.clicks.push("drop") };
  const other = { textContent: "Assinar", click: () => p.clicks.push("ERRO") };
  const location = {
    hostname: u.hostname, pathname: u.pathname,
    get href() { return url; }, set href(v) { p.went = v; }, reload() { p.reloaded = true; },
  };
  let tick;
  const ctx = {
    location, sessionStorage: storage(store), localStorage: storage({}),
    performance: { memory: { usedJSHeapSize: heap } },
    Date: { now: () => p.now },
    setInterval: (f) => (tick = f), setTimeout: (f) => p.timers.push(f),
    document: {
      querySelector: (s) => (s === "video" ? video : s === ".claimable-bonus__icon" ? bonus : null),
      querySelectorAll: () => [claim, other],
    },
    __PG_CONFIG: cfg,
  };
  ctx.window = ctx;
  vm.runInNewContext(code, ctx);
  p.tick = (n = 1) => { while (n-- && !p.went) tick?.(); return p; };
  p.flush = () => { while (p.timers.length) p.timers.shift()(); return p; };
  p.store = store; p.active = !!tick; p.video = video;
  return p;
}
const T = "https://www.twitch.tv/";
const bg = (channels, autoCollect = false) => ({ channels, autoCollect, background: true });

test("não roda fora da Twitch", () => assert.equal(page("https://poke.idleworld.online/", bg(["a1a"])).active, false));
test("coleta desligada: nenhum clique e nenhuma ida ao inventário", () => {
  const p = page(T + "aaa", bg(["aaa"]), { live: true, store: { pgLastCollect: "1" } }).tick(5);
  assert.deepEqual([p.clicks, p.went], [[], null]);
});
test("coleta ligada: pega bônus e visita o inventário a cada 15 min", () => {
  const p = page(T + "aaa", bg(["aaa"], true), { live: true }).tick();
  assert.deepEqual([p.clicks, p.went], [["bonus"], null]);
  p.now += 16 * 60e3;
  assert.equal(p.tick().went, T + "drops/inventory");
  assert.equal(p.store.pgReturn, "aaa");
});
test("inventário: resgata só o drop e volta para a live", () => {
  const p = page(T + "drops/inventory", bg(["aaa"], true), { store: { pgReturn: "aaa" } }).flush();
  assert.deepEqual([p.clicks, p.went], [["drop"], T + "aaa"]);
});
test("inventário aberto pelo usuário ou coleta desligada: não clica", () => {
  assert.deepEqual(page(T + "drops/inventory", bg(["aaa"], true)).flush().clicks, []);
  assert.deepEqual(page(T + "drops/inventory", bg(["aaa"]), { store: { pgReturn: "aaa" } }).flush().clicks, []);
});
test("sem canais: não entra em live nenhuma", () => assert.equal(page(T + "directory/all/tags/pokeidleworld", bg([])).tick(50).went, null));
test("raid para canal fora da lista: volta", () => assert.equal(page(T + "outro", bg(["aaa"]), { live: true }).tick().went, T + "aaa"));
test("offline ou tocando gravação: tenta o próximo", () => {
  assert.equal(page(T + "aaa", bg(["aaa", "bbb"])).tick(4).went, T + "bbb");
  assert.equal(page(T + "aaa", bg(["aaa", "bbb"]), { vod: true }).tick(4).went, T + "bbb");
});
test("todos offline: espera ~5 min antes de recomeçar", () => {
  const store = { pgIndex: "1", pgTried: "1" };
  assert.equal(page(T + "bbb", bg(["aaa", "bbb"]), { store: { ...store } }).tick(14).went, null);
  assert.equal(page(T + "bbb", bg(["aaa", "bbb"]), { store }).tick(15).went, T + "aaa");
});
test("painel aberto: navegação livre e som intacto", () => {
  const p = page(T + "outro", { ...bg(["aaa"]), background: false }, { live: true }).tick(20);
  assert.deepEqual([p.went, p.video.muted], [null, false]);
});
test("memória alta: recarrega só depois de 10 min", () => {
  const p = page(T + "aaa", bg(["aaa"]), { live: true, heap: 2 ** 31 }).tick();
  assert.equal(p.reloaded, false);
  p.now += 11 * 60e3;
  assert.equal(p.tick().reloaded, true);
});
