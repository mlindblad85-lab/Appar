import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";
import { modelKey, reject, toListing, judge, inWindow, nextPage, parseKlaravik, worth, query, valueFrom } from "./core.js";

// Fyndradar: körs varje minut av pg_cron. Läser Traderas officiella API. Lägger aldrig bud.
const API = "https://api.tradera.com/v4";
const DAY_SEARCH = 9000, DAY_PRICE = 950;
const SKIP = /frimärk|vykort|mynt|sedl|böcker|tidning|biljett|resor|samlarbild|dvd|barnkläder|skönhet/i;
const HOT = /dator|telefon|tele|foto|kamera|elektronik|ljud|verktyg|bygg|klock|spel|instrument/i;
const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
const kr = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, " ") + " kr";

Deno.serve(async (req) => {
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: cfg } = await sb.from("fyndradar_config").select("key,value");
  const C: Record<string, string> = Object.fromEntries((cfg || []).map((r) => [r.key, r.value]));
  const put = (key: string, value: string) => sb.from("fyndradar_config").upsert({ key, value });
  let body: any = {}; try { body = await req.json(); } catch { /* tom */ }

  if (body.mail) {
    if (!C.mail_key || req.headers.get("x-mail-key") !== C.mail_key) return json({ ok: false }, 401);
    const rows = parseKlaravik(String(body.mail).slice(0, 2_000_000)).slice(0, 100);
    if (rows.length) await sb.from("fyndradar_items").upsert(rows, { onConflict: "source,ext_id", ignoreDuplicates: true });
    await put("klaravik_last", new Date().toISOString());
    return json({ ok: true, found: rows.length });
  }
  if (!C.cron_key || req.headers.get("x-cron-key") !== C.cron_key) return json({ ok: false }, 401);

  if (!C.vapid_public) {
    const k = webpush.generateVAPIDKeys();
    await sb.from("fyndradar_config").upsert([{ key: "vapid_public", value: k.publicKey }, { key: "vapid_private", value: k.privateKey }]);
    C.vapid_public = k.publicKey; C.vapid_private = k.privateKey;
  }
  webpush.setVapidDetails("mailto:noreply@example.com", C.vapid_public, C.vapid_private);
  async function push(p: unknown) {
    const { data: subs } = await sb.from("fyndradar_push").select("endpoint,sub"); let n = 0;
    for (const s of subs || []) try { await webpush.sendNotification(s.sub, JSON.stringify(p), { TTL: 1800, urgency: "high" }); n++; }
      catch (e: any) { if (e?.statusCode === 404 || e?.statusCode === 410) await sb.from("fyndradar_push").delete().eq("endpoint", s.endpoint); }
    return n;
  }
  if (body.test) return json({ ok: true, sent: await push({ title: "Fyndradar", body: "Notiserna fungerar. Du får en signal när något sticker ut.", url: "./" }) });

  const id = Deno.env.get("TRADERA_APP_ID"), key = Deno.env.get("TRADERA_APP_KEY");
  const now = Date.now(), today = new Date(now).toISOString().slice(0, 10);
  const st = JSON.parse(C.status || "{}");
  if (st.day !== today) Object.assign(st, { day: today, searches: 0, prices: 0, seen: 0 });
  st.last_run = new Date(now).toISOString(); st.connected = !!(id && key); st.error = null;
  const done = async (extra = {}) => { await put("status", JSON.stringify(st)); return json({ ok: !st.error, ...st, ...extra }); };
  if (!id || !key) return done();
  // Efter ett stopp från Tradera väntar vi i stället för att fortsätta fråga.
  if (st.pause_until && now < st.pause_until) { st.error = st.pause_why; return done(); }

  async function api(path: string, post?: unknown) {
    const r = await fetch(API + path, { method: post ? "POST" : "GET", headers: { "X-App-Id": id!, "X-App-Key": key!, Accept: "application/json", ...(post ? { "Content-Type": "application/json" } : {}) }, body: post ? JSON.stringify(post) : undefined, signal: AbortSignal.timeout(9000) });
    if (r.status === 401 || r.status === 403 || r.status === 429) {
      st.pause_until = now + (r.status === 429 ? 15 : 5) * 6e4; st.pause_why = r.status === 429 ? "Tradera bad oss vänta en stund" : "Tradera godkände inte nyckeln";
      throw Object.assign(new Error(st.pause_why), { status: r.status });
    }
    if (!r.ok) throw Object.assign(new Error("Tradera svarade " + r.status), { status: r.status });
    return r.json();
  }

  try {
    const S = { min_save: 500, push_ratio: 0.4, ...JSON.parse(C.settings || "{}") };
    if (C.cats_day !== today) {
      const tree: any = await api("/categories");
      const top = Array.isArray(tree) ? tree : tree.categories || tree.items || [];
      const rows = top.filter((c: any) => c.id && !SKIP.test(c.name)).map((c: any) => ({ id: c.id, name: c.name, every_min: HOT.test(c.name) ? 1 : 5 }));
      if (rows.length) { await sb.from("fyndradar_cats").upsert(rows); await put("cats_day", today); }
    }
    const { data: cats } = await sb.from("fyndradar_cats").select("*");
    const over = (c: any) => (now - new Date(c.new_at || 0).getTime()) / 6e4 / c.every_min;
    const fresh = (cats || []).filter((c) => over(c) >= 0.8).sort((a, b) => over(b) - over(a)).slice(0, 5);
    const auc = (cats || []).sort((a, b) => new Date(a.auc_at || 0).getTime() - new Date(b.auc_at || 0).getTime()).slice(0, 1);
    const raw: any[] = [];
    if (st.searches < DAY_SEARCH) {
      const rs = await Promise.allSettled([
        ...fresh.map(async (c) => {
          const r: any = await api("/search/advanced", { categoryId: c.id, itemType: "BuyItNow", itemStatus: "Active", orderBy: "StartDateDescending", itemsPerPage: 240, pageNumber: 1 });
          raw.push(...(r.items || [])); await sb.from("fyndradar_cats").update({ new_at: st.last_run }).eq("id", c.id);
        }),
        ...auc.map(async (c) => {
          const r: any = await api("/search/advanced", { categoryId: c.id, itemType: "Auction", itemStatus: "Active", orderBy: "EndDateAscending", priceMinimum: 200, itemsPerPage: 240, pageNumber: c.auc_page });
          const it = r.items || []; raw.push(...it.filter((x: any) => inWindow(x.endDate, now)));
          await sb.from("fyndradar_cats").update({ auc_at: st.last_run, auc_page: nextPage(c.auc_page, it, now, r.totalNumberOfPages) }).eq("id", c.id);
        }),
      ]);
      st.searches += rs.length;
      const bad = rs.find((r) => r.status === "rejected") as PromiseRejectedResult | undefined;
      if (bad) st.error = String(bad.reason?.message || bad.reason);
      if (st.pause_until > now) return done();
    }

    const cand: any[] = [], ids = new Set<string>();
    for (const x of raw) {
      const l = toListing(x); if (!l || ids.has(l.ext_id) || reject(l.title, x.longDescription)) continue;
      const m = modelKey(l.title); if (!m || m.key.length < 3) continue;
      if (l.kind === "auktion" && !inWindow(l.ends_at, now)) continue;
      ids.add(l.ext_id); cand.push({ ...l, model: m.key, typ: m.typ });
    }
    st.seen += raw.length;
    const pk = (l: any) => l.model;
    const known = new Map<string, any>(), keys = [...new Set(cand.map(pk))];
    for (let i = 0; i < keys.length; i += 80) {
      const { data } = await sb.from("fyndradar_prices").select("*").in("pk", keys.slice(i, i + 80));
      for (const r of data || []) known.set(r.pk, r);
    }
    const deals: any[] = [], pend = new Map<string, any>();
    const add = (l: any, v: any) => { const j = judge(l, v, S.min_save); if (j) deals.push({ l, j }); };
    for (const l of cand) {
      const v = known.get(pk(l));
      if (v?.fetched_at && now - new Date(v.fetched_at).getTime() < 14 * 864e5) { add(l, v); continue; }
      const prio = l.typ - l.price, o = pend.get(pk(l));
      if (worth(l.price, l.typ) && (!o || prio > o.prio)) pend.set(pk(l), { pk: pk(l), model: l.model, category_id: l.category_id, prio, cand: l, queued_at: st.last_run });
    }
    if (pend.size) await sb.from("fyndradar_prices").upsert([...pend.values()]);

    // Prisuppslag: högst 950 per dygn, jämnt fördelade så att de räcker hela dagen.
    const minute = (now - Date.parse(today)) / 6e4, left = Math.min(4, Math.floor(80 + minute * 0.6) - st.prices, DAY_PRICE - st.prices);
    if (left > 0) {
      const { data: q } = await sb.from("fyndradar_prices").select("*").not("cand", "is", null).gte("queued_at", new Date(now - 2 * 36e5).toISOString()).order("prio", { ascending: false }).limit(left);
      for (const r of q || []) {
        st.prices++; let v: any = {};
        const from = new Date(now - 90 * 864e5).toISOString().slice(0, 10);
        try { v = await api(`/pricing/sold-items?query=${encodeURIComponent(query(r.model))}&soldFrom=${from}`); }
        catch (e: any) { if (e.status !== 400 && e.status !== 404) throw e; }
        const p = valueFrom(v.items, r.model);
        await sb.from("fyndradar_prices").update({ ...p, fetched_at: st.last_run, cand: null }).eq("pk", r.pk);
        if (r.cand.kind === "fast" || inWindow(r.cand.ends_at, now)) add(r.cand, p);
      }
    }

    for (const { l, j } of deals) {
      const { typ: _t, ...row } = l;
      await sb.from("fyndradar_items").upsert({ ...row, value: j.value, low: j.low, high: j.high, score: j.score, wary: j.wary, checked_at: st.last_run }, { onConflict: "source,ext_id" });
    }

    // Kontrollera att visade fynd finns kvar och har samma pris.
    const { data: chk } = await sb.from("fyndradar_items").select("*").eq("source", "tradera").eq("ended", false).order("checked_at", { ascending: true }).limit(5);
    for (const r of chk || []) {
      const u: any = { checked_at: st.last_run };
      try {
        const it: any = await api("/items/" + r.ext_id);
        const price = r.kind === "fast" ? it.buyItNowPrice : it.nextBid || it.maxBid;
        if (it.status?.ended || it.status?.gotWinner || !price) u.ended = true;
        else { const j = judge({ ...r, price }, { suggested: r.value, low: r.low }, S.min_save); u.price = price; u.bids = it.totalBids ?? r.bids; if (j) u.score = j.score; else u.ended = true; }
      } catch (e: any) { if (e.status === 404 || e.status === 410) u.ended = true; else throw e; }
      await sb.from("fyndradar_items").update(u).eq("id", r.id);
    }

    // Notiser: varje fynd högst en gång, högst tre per körning.
    const { data: hot } = await sb.from("fyndradar_items").select("*").eq("source", "tradera").eq("ended", false).eq("hidden", false).is("notified_at", null).gte("found_at", new Date(now - 6 * 36e5).toISOString()).order("score", { ascending: false }).limit(20);
    let n = 0;
    for (const r of hot || []) {
      if (n >= 3) break;
      if (r.price / r.value > S.push_ratio || r.value - r.price < S.min_save) continue;
      if (r.kind === "auktion" && !inWindow(r.ends_at, now)) continue;
      if (await push({ title: `${kr(r.price)}: ${r.title}`.slice(0, 90), body: `${r.kind === "auktion" ? "Auktion. " : ""}Brukar säljas för ${kr(r.value)}.${r.wary ? " Misstänkt billigt, kontrollera noga." : ""}`, url: r.url, tag: r.ext_id })) {
        await sb.from("fyndradar_items").update({ notified_at: st.last_run }).eq("id", r.id); n++;
      }
    }
    if (new Date(now).getUTCMinutes() === 7) {
      await sb.from("fyndradar_items").delete().lt("found_at", new Date(now - 7 * 864e5).toISOString());
      await sb.from("fyndradar_prices").delete().is("fetched_at", null).lt("queued_at", new Date(now - 6 * 36e5).toISOString());
    }
    return done({ raw: raw.length, cand: cand.length, deals: deals.length, pushed: n });
  } catch (e: any) { st.error = String(e?.message || e).slice(0, 200); return done(); }
});
