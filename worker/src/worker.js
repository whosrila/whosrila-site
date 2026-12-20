/**
 * whosrila-downloads
 *
 * Hands a paying customer their files and nobody else.
 *
 * Stripe cannot deliver files — it only offers a confirmation page, a
 * redirect, or an invoice PDF. So the payment link redirects to
 *   https://whosrila.com/download/?session_id={CHECKOUT_SESSION_ID}
 * and that page asks this Worker what was bought.
 *
 * The Worker asks Stripe directly whether that session is paid. The browser
 * never gets to assert it, so a forged session_id buys nothing. Files are
 * streamed out of R2 through the Worker, which means the bucket itself stays
 * private — there is no public URL to leak.
 *
 * Nothing secret lives in this file. STRIPE_SECRET_KEY is a Worker secret,
 * set with `wrangler secret put`, and is never sent to the browser.
 */

const CORS_ORIGIN = "https://whosrila.com";

// How long after purchase the link keeps working. Stripe sessions do not
// expire on their own, so without this a session_id would be a permanent
// download token the day someone pastes it into a group chat.
const DOWNLOAD_WINDOW_DAYS = 7;

// Cap per purchase, counted in KV. Generous enough for re-downloads across a
// couple of devices, low enough that a shared link is worthless. Set the
// DOWNLOADS KV binding to enable it; without it the cap is simply not applied.
const MAX_DOWNLOADS = 12;

/**
 * Stripe product name -> the files that purchase entitles you to.
 * The key must match the product name in Stripe EXACTLY, and the values must
 * match the object names in the R2 bucket exactly.
 *
 * On 13 Aug, Made You needs a line here and inside the bundle array.
 */
const CATALOG = {
  "WHOSRILA - Complete Digital Collection": [
    "WHOSRILA - Complete Digital Collection.zip",
  ],
  "WHOSRILA - Made You":               ["WHOSRILA - Made You.mp3"],
  // 256 kbps rather than the 320 of the others, so it fit the dashboard upload.
  "WHOSRILA - Angels On A Sofa":       ["WHOSRILA - Angels On A Sofa.mp3"],
  "WHOSRILA - For Me":                 ["WHOSRILA - For Me.mp3"],
  "WHOSRILA - Fully Meech (Acoustic)": ["WHOSRILA - Fully Meech (Acoustic).mp3"],
  "WHOSRILA - Kingston":               ["WHOSRILA - Kingston.mp3"],
  "WHOSRILA - Blue Notes":             ["WHOSRILA - Blue Notes.mp3"],
  "WHOSRILA - Protection":             ["WHOSRILA - Protection.mp3"],
  "WHOSRILA - Gratitude":              ["WHOSRILA - Gratitude.mp3"],
  "WHOSRILA - Top Form":               ["WHOSRILA - Top Form.mp3"],
  // Key copied from the bucket listing rather than typed: the apostrophe is a
  // straight ' and the Stripe product name has to match this string exactly,
  // because that is what the lookup on line ~107 keys off.
  "WHOSRILA - Outta' Line":            ["WHOSRILA - Outta' Line.mp3"],
};

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": CORS_ORIGIN,
      "cache-control": "no-store",
    },
  });

/**
 * Ask Stripe about the session and work out what it entitles the buyer to.
 * Every path that is not a completed, paid, in-window session returns an
 * error — the caller never decides this for itself.
 */
async function resolveOrder(sessionId, env) {
  if (!sessionId || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) {
    return { error: "That download link is not valid.", status: 400 };
  }

  const res = await fetch(
    "https://api.stripe.com/v1/checkout/sessions/" +
      encodeURIComponent(sessionId) +
      "?expand[]=line_items",
    { headers: { Authorization: "Bearer " + env.STRIPE_SECRET_KEY } }
  );

  if (res.status === 404) {
    return { error: "We could not find that order.", status: 404 };
  }
  if (!res.ok) {
    // Stripe is down or the key is wrong. Do not imply the customer did
    // anything wrong, and do not leak the reason.
    console.error("stripe lookup failed", res.status, await res.text());
    return { error: "We could not reach Stripe just now. Try again shortly.", status: 502 };
  }

  const session = await res.json();

  if (session.payment_status !== "paid") {
    return { error: "That order has not been paid.", status: 402 };
  }

  const ageDays = (Date.now() / 1000 - session.created) / 86400;
  if (ageDays > DOWNLOAD_WINDOW_DAYS) {
    return {
      error:
        "This download link has expired. Email press@whosrila.com and we will send your files.",
      status: 410,
    };
  }

  const files = [];
  for (const item of session.line_items?.data ?? []) {
    for (const key of CATALOG[item.description] ?? []) {
      if (!files.includes(key)) files.push(key);
    }
  }

  if (!files.length) {
    // Paid for something the catalogue does not know about — usually a
    // product renamed in Stripe without updating CATALOG above.
    console.error(
      "no catalog match",
      (session.line_items?.data ?? []).map((i) => i.description)
    );
    return {
      error: "We could not match your order to a file. Email press@whosrila.com.",
      status: 500,
    };
  }

  // amount_total (in cents) and currency ride along so the download page can
  // report real revenue to the ad platforms. Without them a Purchase event
  // still fires, but valueless — and a campaign cannot tell a $2.99 floor
  // sale from a $25 bundle, which is the whole point of pay-what-you-want.
  return {
    files,
    email: session.customer_details?.email ?? null,
    amount_total: session.amount_total ?? null,
    currency: session.currency ? session.currency.toUpperCase() : null,
  };
}

/** What did I buy? Called by the download page to render the list. */
async function handleOrder(url, env) {
  const order = await resolveOrder(url.searchParams.get("session_id"), env);
  if (order.error) return json({ error: order.error }, order.status);

  return json({
    email: order.email,
    amount_total: order.amount_total,
    currency: order.currency,
    files: order.files.map((key) => ({
      name: key,
      url:
        new URL(url).origin +
        "/api/file?session_id=" +
        encodeURIComponent(url.searchParams.get("session_id")) +
        "&key=" +
        encodeURIComponent(key),
    })),
  });
}

/** Stream one file, after checking this session actually paid for it. */
async function handleFile(url, env) {
  const sessionId = url.searchParams.get("session_id");
  const key = url.searchParams.get("key");

  const order = await resolveOrder(sessionId, env);
  if (order.error) return json({ error: order.error }, order.status);

  // Paying for a single must not let you fetch the bundle by editing the URL.
  if (!order.files.includes(key)) {
    return json({ error: "That file is not part of your order." }, 403);
  }

  if (env.DOWNLOADS) {
    const counter = "dl:" + sessionId;
    const used = parseInt((await env.DOWNLOADS.get(counter)) || "0", 10);
    if (used >= MAX_DOWNLOADS) {
      return json(
        { error: "This link has been used too many times. Email press@whosrila.com." },
        429
      );
    }
    await env.DOWNLOADS.put(counter, String(used + 1), {
      expirationTtl: DOWNLOAD_WINDOW_DAYS * 86400,
    });
  }

  const object = await env.FILES.get(key);
  if (!object) {
    console.error("missing from R2:", key);
    return json({ error: "That file is missing. Email press@whosrila.com." }, 404);
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("cache-control", "no-store");
  headers.set("access-control-allow-origin", CORS_ORIGIN);
  // RFC 5987 form as well, so the apostrophe in "Outta' Line" and the
  // spaces survive the trip intact.
  headers.set(
    "content-disposition",
    'attachment; filename="' +
      key.replace(/"/g, "") +
      '"; filename*=UTF-8\'\'' +
      encodeURIComponent(key)
  );

  return new Response(object.body, { headers });
}


/**
 * Cart checkout. The shop posts the product names in the cart; this builds
 * one Stripe Checkout Session with a line per song, so a fan pays once for
 * several. Prices come from Stripe itself (looked up by product name), never
 * from the browser, so nobody can edit the cart into a cheaper order.
 * Pay-what-you-want prices are skipped: Stripe only allows those alone.
 * The session redirects to the same /download/ page the payment links use,
 * and resolveOrder above already hands over every file in the order.
 */
const MAX_CART = 20;
const MAX_CENTS = 50000; // $500 per item, a guard against typos

async function stripe(path, env, body) {
  const res = await fetch("https://api.stripe.com/v1/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + env.STRIPE_SECRET_KEY,
      ...(body ? { "content-type": "application/x-www-form-urlencoded" } : {}),
    },
    body: body ? body.toString() : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) console.error("stripe", path, res.status, JSON.stringify(data.error || data));
  return { ok: res.ok, data };
}

async function priceMap(env) {
  // name -> fixed price id, for active one-off prices of active products
  const map = {};
  let after = "";
  for (let page = 0; page < 5; page++) {
    const { ok, data } = await stripe(
      "prices?active=true&type=one_time&limit=100&expand[]=data.product" + after, env);
    if (!ok) return null;
    for (const p of data.data || []) {
      const prod = p.product;
      if (!prod || typeof prod !== "object" || !prod.active) continue;
      if (p.custom_unit_amount || p.unit_amount == null) continue;
      if (!(prod.name in map)) map[prod.name] = { id: p.id, amount: p.unit_amount, currency: p.currency, product: prod.id };
    }
    if (!data.has_more) break;
    after = "&starting_after=" + data.data[data.data.length - 1].id;
  }
  return map;
}

async function handleCheckout(request, env) {
  // items: product names, or {id, amount} where amount is what the fan chose to
  // pay in dollars (pay what you want). The amount is never trusted below the
  // song's own Stripe price, and is capped so a typo can't charge hundreds.
  let raw;
  try {
    raw = (await request.json()).items;
  } catch {
    return json({ error: "Your cart could not be read." }, 400);
  }
  if (!Array.isArray(raw)) return json({ error: "Your cart could not be read." }, 400);
  const want = {};
  for (const it of raw) {
    const id = typeof it === "string" ? it : it && it.id;
    if (typeof id !== "string" || !(id in CATALOG) || id in want) continue;
    const amt = it && typeof it === "object" ? Number(it.amount) : NaN;
    want[id] = Number.isFinite(amt) ? Math.round(amt * 100) : null;
  }
  const names = Object.keys(want);
  if (!names.length) return json({ error: "Your cart is empty." }, 400);
  if (names.length > MAX_CART) return json({ error: "Too many items in one order." }, 400);

  const prices = await priceMap(env);
  if (!prices) return json({ error: "We could not reach Stripe just now. Try again shortly." }, 502);

  const form = new URLSearchParams();
  form.set("mode", "payment");
  form.set("success_url", "https://whosrila.com/download/?session_id={CHECKOUT_SESSION_ID}");
  form.set("cancel_url", "https://whosrila.com/shop/?cart=open");
  let i = 0;
  for (const n of names) {
    if (!prices[n]) {
      console.error("no fixed price for", n);
      return json({ error: n.replace("WHOSRILA - ", "") + " can't be bought in a cart yet. Buy it on its own for now." }, 409);
    }
    const p = prices[n], cents = want[n];
    if (cents != null && cents > p.amount) {
      if (cents > MAX_CENTS) return json({ error: "The most you can pay for one item here is $" + MAX_CENTS / 100 + "." }, 400);
      form.set("line_items[" + i + "][price_data][currency]", p.currency);
      form.set("line_items[" + i + "][price_data][product]", p.product);
      form.set("line_items[" + i + "][price_data][unit_amount]", String(cents));
    } else {
      form.set("line_items[" + i + "][price]", p.id);
    }
    form.set("line_items[" + i + "][quantity]", "1");
    i++;
  }

  const { ok, data } = await stripe("checkout/sessions", env, form);
  if (!ok || !data.url) {
    return json({ error: "Checkout could not start just now. Try again shortly." }, 502);
  }
  return json({ url: data.url });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "access-control-allow-origin": CORS_ORIGIN,
          "access-control-allow-methods": "GET, POST, OPTIONS",
          "access-control-allow-headers": "content-type",
          "access-control-max-age": "86400",
        },
      });
    }

    try {
      if (request.method === "POST" && url.pathname === "/api/checkout") {
        return await handleCheckout(request, env);
      }
      if (request.method !== "GET") return json({ error: "Method not allowed." }, 405);
      if (url.pathname === "/api/order") return await handleOrder(url, env);
      if (url.pathname === "/api/file")  return await handleFile(url, env);
    } catch (err) {
      console.error("unhandled", err && err.stack);
      return json({ error: "Something went wrong. Email press@whosrila.com." }, 500);
    }

    return json({ error: "Not found." }, 404);
  },
};
