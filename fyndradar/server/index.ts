import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";
import { scale, gate, fits, DAY, priority, modelKey, reject, toListing, judge, inWindow, nextPage, parseKlaravik, worth, query, valueFrom, TYPOS, typoIn, toCar, toComp, carGuess, carValue, badCar, badItem, elsewhere } from "./core.js";

// Fyndradar: körs varje minut av pg_cron. Läser Traderas officiella API. Lägger aldrig bud.
const API = "https://api.tradera.com/v4";
const CHINA = [2011, 2012, 2007, 2022], CARS = 1001, DAY_SEARCH = 9400, DAY_PRICE = 950;
const SKIP = /frimärk|vykort|mynt|sedl|böcker|tidning|biljett|resor|samlarbild|dvd|kläder|skor$|accessoar|konst|samlarsak|antikt|smycken|barnartik|skönhet|^fordon$/i;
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
      const rows = top.filter((c: any) => c.id && !SKIP.test(c.name)).map((c: any) => ({ id: c.id, name: c.name, every_min: HOT.test(c.name) ? 2 : 10 }));
      // Porslin, glas och silver ligger under Antikt & Design
      rows.push({ id: 2011, name: "Keramik & porslin, svenskt", every_min: 5 }, { id: 2012, name: "Keramik & porslin, utländskt", every_min: 5 }, { id: 2007, name: "Glas", every_min: 5 }, { id: 2022, name: "Silver", every_min: 10 });
      if (rows.length > 4) { await sb.from("fyndradar_cats").upsert(rows); await put("cats_day", today); }
    }
    const { data: cats } = await sb.from("fyndradar_cats").select("*");
    const over = (c: any) => (now - new Date(c.new_at || 0).getTime()) / 6e4 / c.every_min;
    const min = Math.floor(now / 6e4), pace = (minute0: number) => Math.min(DAY_SEARCH, Math.floor(40 + minute0 * 6.5));
    const fresh = (cats || []).filter((c) => over(c) >= 0.8).sort((a, b) => over(b) - over(a)).slice(0, min % 2 ? 2 : 3);
    const auc = (cats || []).sort((a, b) => new Date(a.auc_at || 0).getTime() - new Date(b.auc_at || 0).getTime()).slice(0, min % 2 ? 2 : 1);
    const raw: any[] = [], cars: any[] = [], typos = Object.keys(TYPOS);
    const search = (o: any) => api("/search/advanced", { itemStatus: "Active", itemsPerPage: 240, pageNumber: 1, ...o }) as Promise<any>;
    if (st.searches < DAY_SEARCH) {
      const jobs: Promise<any>[] = [
        ...fresh.map(async (c) => {
          const r = await search({ categoryId: c.id, itemType: "BuyItNow", orderBy: "StartDateDescending" });
          raw.push(...(r.items || [])); await sb.from("fyndradar_cats").update({ new_at: st.last_run }).eq("id", c.id);
        }),
        ...auc.map(async (c) => {
          const r = await search({ categoryId: c.id, itemType: "Auction", orderBy: "EndDateAscending", priceMinimum: CHINA.includes(c.id) ? 1 : 100, pageNumber: c.auc_page });
          const it = r.items || []; raw.push(...it.filter((x: any) => inWindow(x.endDate, now, DAY)));
          await sb.from("fyndradar_cats").update({ auc_at: st.last_run, auc_page: nextPage(c.auc_page, it, now, r.totalNumberOfPages) }).eq("id", c.id);
        }),
        // Bilar: varannan minut de nyaste, varannan minut nästa sida i hela beståndet.
        (async () => {
          if (min % 4 === 2) return;
          const page = min % 2 ? 1 : (st.car_page || 2);
          const r = await search({ categoryId: CARS, orderBy: "StartDateDescending", pageNumber: page });
          cars.push(...(r.items || [])); if (page > 1) st.car_page = page >= (r.totalNumberOfPages || 1) ? 2 : page + 1;
        })(),
      ];
      if (min % 3 === 0) jobs.push((async () => {
        const w = typos[(min / 3) % typos.length], r = await search({ categoryId: 0, searchWords: w, orderBy: "StartDateDescending" });
        raw.push(...(r.items || []).filter((x: any) => typoIn(x.shortDescription) && (x.itemType !== "Auction" || inWindow(x.endDate, now, DAY))));
      })());
      const rs = await Promise.allSettled(jobs);
      st.searches += rs.length;
      const bad = rs.find((r) => r.status === "rejected") as PromiseRejectedResult | undefined;
      if (bad) st.error = String(bad.reason?.message || bad.reason);
      if (st.pause_until > now) return done();
    }

    const cand: any[] = [], ids = new Set<string>();
    for (const x of raw) {
      const l = toListing(x); if (!l || ids.has(l.ext_id) || reject(l.title, x.longDescription)) continue;
      const m = modelKey(l.title); if (!m || m.key.length < 3) continue;
      if (l.kind === "auktion" && !inWindow(l.ends_at, now, DAY)) continue;
      ids.add(l.ext_id); const typo = typoIn(l.title);
      cand.push({ ...l, model: m.key, typ: m.typ, prio: priority(l, m, now), china: !!m.china, ...(typo || m.china ? { info: { ...(typo ? { typo } : {}), ...(m.china ? { antal: m.qty } : {}) } } : {}) });
    }
    const carCand: any[] = [];
    for (const x of cars) { const l = toCar(x); if (l && !ids.has(l.ext_id)) { ids.add(l.ext_id); carCand.push(l); } }
    st.seen += raw.length + cars.length;
    const pk = (l: any) => l.model;
    const known = new Map<string, any>(), keys = [...new Set([...cand, ...carCand].map(pk))];
    for (let i = 0; i < keys.length; i += 60) {
      const { data } = await sb.from("fyndradar_prices").select("*").in("pk", keys.slice(i, i + 60));
      for (const r of data || []) known.set(r.pk, r);
    }
    const deals: any[] = [], pend = new Map<string, any>();
    const add = (l: any, v: any) => { const j = judge(l, v, S.min_save); if (j) deals.push({ l, j }); };
    for (const l of cand) {
      const v = known.get(pk(l));
      if (v?.fetched_at && v.comps && now - new Date(v.fetched_at).getTime() < 14 * 864e5) { const w = scale(l, v); if (fits(l, w)) add(l, w); continue; }
      const prio = l.prio, o = pend.get(pk(l));
      if ((l.china || worth(l.price, l.typ)) && (!o || prio > o.prio)) pend.set(pk(l), { pk: pk(l), model: l.model, category_id: l.category_id, prio, cand: l, queued_at: st.last_run });
    }
    const thisYear = new Date(now).getUTCFullYear();
    for (const l of carCand) {
      const v = known.get(l.model);
      if (v?.fetched_at && now - new Date(v.fetched_at).getTime() < 7 * 864e5) { add(l, carValue(v.comps, l)); continue; }
      const prio = carGuess(l, thisYear) / l.price, o = pend.get(l.model);
      if (prio > 1.1 && l.info.year < thisYear && (!o || prio > o.prio)) pend.set(l.model, { pk: l.model, model: l.model, category_id: l.category_id, prio, cand: l, queued_at: st.last_run });
    }
    if (pend.size) await sb.from("fyndradar_prices").upsert([...pend.values()]);

    // Prisuppslag: högst 950 per dygn, jämnt fördelade så att de räcker hela dagen.
    const minute = (now - Date.parse(today)) / 6e4, left = Math.min(20, Math.floor(80 + minute * 0.6) - st.prices, DAY_PRICE - st.prices);
    if (left > 0) {
      const { data: q } = await sb.from("fyndradar_prices").select("*").not("cand", "is", null).not("pk", "like", "bil|%").gte("queued_at", new Date(now - 2 * 36e5).toISOString()).order("prio", { ascending: false }).limit(left);
      for (const r of q || []) {
        st.prices++; let v: any = {};
        const from = new Date(now - (r.model.startsWith("porslin|") ? 45 : 90) * 864e5).toISOString().slice(0, 10);
        try { v = await api(`/pricing/sold-items?query=${encodeURIComponent(query(r.model))}&soldFrom=${from}`); }
        catch (e: any) { if (e.status !== 400 && e.status !== 404) throw e; }
        const { cats: comps = [], ...p }: any = valueFrom(v.items, r.model);
        await sb.from("fyndradar_prices").update({ ...p, comps, fetched_at: st.last_run, cand: null }).eq("pk", r.pk);
        const w = scale(r.cand, { ...p, comps });
        if (fits(r.cand, w) && (r.cand.kind !== "auktion" || inWindow(r.cand.ends_at, now, DAY))) add(r.cand, w);
      }
    }

    // Jämförelsebilar: samma modell och årsmodell plus minus ett år. Används i sju dagar.
    const room = Math.min(3, pace(minute) - st.searches);
    if (room > 0) {
      const { data: q } = await sb.from("fyndradar_prices").select("*").not("cand", "is", null).like("pk", "bil|%").order("prio", { ascending: false }).limit(room);
      for (const r of q || []) {
        const c = r.cand, y = c.info.year; st.searches++;
        const res = await search({ categoryId: CARS, searchWords: c.info.brand + " " + c.info.model, numberAttributes: [{ key: "model_year_numeric", filterFrom: y - 1, filterTo: y + 1 }] });
        const g = [c.info.brand, c.info.model, c.info.fuel, c.info.gear].join("|"), comps = (res.items || []).map(toComp).filter((x: any) => x && x.g === g);
        const v = carValue(comps, c);
        await sb.from("fyndradar_prices").update({ comps, suggested: v.suggested, low: v.low, high: v.high, fetched_at: st.last_run, cand: null }).eq("pk", r.pk);
        add(c, v);
      }
    }

    // Läs hela annonsen innan ett nytt fynd visas. Dolda och avslutade kommer inte tillbaka.
    const seenIds = new Set<string>();
    if (deals.length) { const { data } = await sb.from("fyndradar_items").select("ext_id").eq("source", "tradera").in("ext_id", deals.map((d) => d.l.ext_id)); for (const r of data || []) seenIds.add(r.ext_id); }
    const newDeals = deals.filter((d) => !seenIds.has(d.l.ext_id)).sort((a, b) => b.j.score - a.j.score).slice(0, 8);
    for (const d of newDeals) {
      const it: any = await api("/items/" + d.l.ext_id).catch((e: any) => { if (e.status === 404 || e.status === 410) return null; throw e; });
      d.bad = !it || it.status?.ended || (d.l.kind === "bil" ? badCar(d.l.title, it.longDescription) || elsewhere(it.seller?.alias, it.longDescription) : badItem(it.longDescription)) || !!gate(d.l, it.longDescription);
    }
    for (const { l, j, bad } of newDeals) {
      const { typ: _t, prio: _p, china: _c, ...row } = l;
      await sb.from("fyndradar_items").upsert({ ...row, value: j.value, low: j.low, high: j.high, score: j.score, wary: j.wary, ended: !!bad, checked_at: st.last_run }, { onConflict: "source,ext_id" });
    }

    // Kontrollera att visade fynd finns kvar och har samma pris.
    const { data: chk } = await sb.from("fyndradar_items").select("*").eq("source", "tradera").eq("ended", false).order("checked_at", { ascending: true }).limit(6);
    const base = new Map<string, any>();
    { const { data } = await sb.from("fyndradar_prices").select("pk,suggested,low,comps").in("pk", (chk || []).filter((r) => r.kind !== "bil" && r.model).map((r) => r.model)); for (const p of data || []) base.set(p.pk, p); }
    for (const r of chk || []) {
      const b = base.get(r.model); if (b?.comps && !fits(r, b)) { await sb.from("fyndradar_items").update({ ended: true, checked_at: st.last_run }).eq("id", r.id); continue; }
      const u: any = { checked_at: st.last_run };
      try {
        const it: any = await api("/items/" + r.ext_id);
        const price = r.kind !== "auktion" ? it.buyItNowPrice : it.nextBid || it.maxBid;
        if (it.status?.ended || it.status?.gotWinner || !price || (r.kind === "bil" ? badCar(r.title, it.longDescription) || elsewhere(it.seller?.alias, it.longDescription) : reject(r.title) || badItem(it.longDescription)) || gate({ ...r, price }, it.longDescription)) u.ended = true;
        else { const j = judge({ ...r, price }, { suggested: r.value, low: r.low }, S.min_save); u.price = price; u.bids = it.totalBids ?? r.bids; if (j) u.score = j.score; else u.ended = true; }
      } catch (e: any) { if (e.status === 404 || e.status === 410) u.ended = true; else throw e; }
      await sb.from("fyndradar_items").update(u).eq("id", r.id);
    }

    // Notiser: varje fynd högst en gång, högst tre per körning.
    const { data: hot } = await sb.from("fyndradar_items").select("*").eq("source", "tradera").eq("ended", false).eq("hidden", false).is("notified_at", null).gte("found_at", new Date(now - 6 * 36e5).toISOString()).order("score", { ascending: false }).limit(20);
    // Högst en notis per modell och halvdygn, så att en säljare med många likadana inte fyller telefonen.
    const { data: sentRows } = await sb.from("fyndradar_items").select("model").gte("notified_at", new Date(now - 12 * 36e5).toISOString());
    const sent = new Set((sentRows || []).map((r) => r.model)); let n = 0;
    for (const r of hot || []) {
      if (n >= 3) break;
      if (r.model && sent.has(r.model)) continue;
      if (r.kind === "bil" ? r.price / r.value > 0.62 || r.value - r.price < 20000 : r.price / r.value > S.push_ratio || r.value - r.price < S.min_save) continue;
      if (r.kind === "auktion" && !inWindow(r.ends_at, now)) continue;
      const warn = r.wary ? "Misstänkt billigt, kontrollera säljaren. " : "";
      const end = r.ends_at ? new Date(r.ends_at).toLocaleTimeString("sv-SE", { timeZone: "Europe/Stockholm", hour: "2-digit", minute: "2-digit" }) : "";
      const text = r.kind === "bil" ? `${r.info.year}, ${kr(r.info.km / 10).replace(" kr", "")} mil, ${String(r.info.fuel).toLowerCase()}, ${String(r.info.gear).toLowerCase()}. Liknande ligger ute för ${kr(r.value)}.`
        : r.kind === "auktion" ? `Slutar ${end}. ${r.bids || 0} bud. Brukar säljas för ${kr(r.value)}.`
        : `Spara ${kr(r.value - r.price)}. Brukar säljas för ${kr(r.value)}. Fast pris.`;
      if (await push({ title: `${kr(r.price)}: ${r.title}`.slice(0, 90), body: warn + text, url: r.url, tag: r.ext_id })) {
        sent.add(r.model);
        await sb.from("fyndradar_items").update({ notified_at: st.last_run }).eq("id", r.id); n++;
      }
    }
    if (new Date(now).getUTCMinutes() === 7) {
      await sb.from("fyndradar_items").delete().lt("found_at", new Date(now - 7 * 864e5).toISOString());
      await sb.from("fyndradar_prices").delete().is("fetched_at", null).lt("queued_at", new Date(now - 6 * 36e5).toISOString());
    }
    return done({ raw: raw.length, cand: cand.length, cars: carCand.length, deals: deals.length, nya: newDeals.length, pushed: n });
  } catch (e: any) { st.error = String(e?.message || e).slice(0, 200); return done(); }
});
