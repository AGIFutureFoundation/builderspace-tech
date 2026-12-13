/* Credits Concierge — working prototype logic (client-side only).
   Mirrors credits_concierge/guardrails.py, voice.py, ledger.py, catalogue.py.
   SAMPLE DATA ONLY: this module never claims credits, sends messages,
   places calls, signs, or moves funds. No network calls. */
(function (root) {
  "use strict";

  var SPEND_CAP_USD = 0.0;
  var ALLOWLIST = ["builderbase.com", "notte.cc", "api.notte.cc", "app.traceroot.ai",
    "platform.openai.com", "photon.codes", "primitive.dev"];
  var APPROVAL_GATES = ["card_entry", "password_creation", "signature", "purchase",
    "account_creation", "terms_acceptance_binding", "claim_submit"];
  var PAY_TO = "0x2D0FF67e53a9E042DeBD341d4cBD9bc82e542352"; // receive-only, Base
  var USDC_BASE = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
  var DISCLOSURE = "Hi, I'm Ask, an AI agent calling on behalf of Mike Rice and the AGI Future Foundation.";

  /* Honest sample presets — offered amounts from the Dec 13, 2026 event listing.
     Status is claim-pending unless noted; nothing here is held. */
  var SAMPLE_VENDORS = [
    { vendor: "OpenAI", url: "https://platform.openai.com", amountUsd: 100,
      status: "offered — claim pending (may be first 100 checked-in)", sample: true },
    { vendor: "Photon", url: "https://photon.codes", amountUsd: 100,
      status: "offered — claim pending", sample: true },
    { vendor: "Primitive", url: "https://primitive.dev", amountUsd: 500,
      status: "offered — claim surface unverified, verify at booth", sample: true },
    { vendor: "Notte", url: "https://notte.cc", amountUsd: 0,
      status: "live verified Dec 13 (free plan, $29.98 balance) — no credit amount entered", sample: true },
    { vendor: "Custom vendor (sample)", url: "https://example.com", amountUsd: 250,
      status: "sample only — not on allowlist, guardrail should block it", sample: true }
  ];

  var X402_CATALOGUE = [
    { path: "/.well-known/x402", priceUsd: null, name: "x402 catalogue", status: "free" },
    { path: "/llms.txt", priceUsd: null, name: "llms.txt", status: "free" },
    { path: "/search", priceUsd: 0.05, name: "Estate search", status: "live-priced" },
    { path: "/data/robotics/record", priceUsd: 0.25, name: "Robotics scenario record", status: "live-priced" },
    { path: "/data/edgar/graded", priceUsd: 0.50, name: "Graded EDGAR record", status: "live-priced" },
    { path: "/data/mmh/record", priceUsd: 0.10, name: "MMH record", status: "live-priced-with-caveat" },
    { path: "/credits/search", priceUsd: null, name: "Register search (free tier)", status: "free" },
    { path: "/credits/arbitrage", priceUsd: 0.25, name: "Knowledge-arbitrage signals", status: "provisional-price" },
    { path: "/credits/opportunities", priceUsd: 0.05, name: "Credit opportunities", status: "provisional-price" },
    { path: "/credits/verification", priceUsd: 0.25, name: "Claim verification report", status: "provisional-price" },
    { path: "/credits/ledger-export", priceUsd: 0.50, name: "Credits ledger export", status: "provisional-price" },
    { path: "/data/agent-registries/record", priceUsd: 0.10, name: "Agent registry record", status: "provisional-price" }
  ];

  function checkUrl(url) {
    var host = "";
    try { host = new URL(String(url || "")).hostname.toLowerCase(); }
    catch (e) { return { ok: false, host: "", reason: "not a valid URL" }; }
    var ok = ALLOWLIST.some(function (d) { return host === d || host.endsWith("." + d); });
    return { ok: ok, host: host, reason: ok ? "domain on allowlist" : "domain not allowlisted: " + host };
  }

  function checkSpend(amountUsd) {
    var n = Number(amountUsd);
    if (!isFinite(n) || n < 0) return { ok: false, reason: "spend amount must be a number ≥ 0" };
    return n > SPEND_CAP_USD
      ? { ok: false, reason: "spend $" + n.toFixed(2) + " exceeds hard cap $" + SPEND_CAP_USD.toFixed(2) }
      : { ok: true, reason: "$0 spend cap — no payment method touched" };
  }

  function gate(action, approved) {
    if (APPROVAL_GATES.indexOf(action) !== -1 && !approved)
      return { ok: false, reason: "human approval required: " + action };
    return { ok: true, reason: approved ? "approval recorded (sample)" : "action not gated" };
  }

  /* Full guardrail run. Verdict is never "claimed" — at best
     "ready-for-human-review (sample, nothing submitted)". */
  function guardrailCheck(input) {
    input = input || {};
    var steps = [];
    var vendor = String(input.vendor || "").trim();
    steps.push({ name: "vendor named", ok: !!vendor,
      detail: vendor ? vendor : "enter a vendor name" });
    var u = checkUrl(input.url);
    steps.push({ name: "allowlist", ok: u.ok, detail: u.reason });
    var s = checkSpend(input.spendUsd == null ? 0 : input.spendUsd);
    steps.push({ name: "spend cap", ok: s.ok, detail: s.reason });
    var amt = Number(input.amountUsd);
    steps.push({ name: "credit amount sane", ok: isFinite(amt) && amt >= 0,
      detail: isFinite(amt) && amt >= 0
        ? "$" + amt.toFixed(2) + " offered (sample) — not counted as held without in-account evidence"
        : "amount must be a number ≥ 0" });
    var g = gate(input.action || "claim_submit", !!input.approved);
    steps.push({ name: "approval gate", ok: g.ok, detail: g.reason });
    steps.push({ name: "evidence rule", ok: true,
      detail: "ledger counts nothing as claimed without confirmation evidence" });
    var blocked = steps.some(function (x) { return !x.ok && x.name !== "approval gate"; });
    var verdict = blocked ? "blocked"
      : (!g.ok ? "awaiting-approval" : "ready-for-human-review");
    return { steps: steps, verdict: verdict, submitted: false, sample: true,
      note: "Prototype only — nothing was submitted, claimed, or paid." };
  }

  /* Voice reply parser — mirrors voice.py. Unclear never approves; negation wins. */
  function parseReply(text, dtmf) {
    var d = String(dtmf == null ? "" : dtmf).trim();
    if (d === "1") return "approved";
    if (d === "2") return "denied";
    var t = String(text || "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
    var words = {};
    t.split(" ").forEach(function (w) { if (w) words[w] = true; });
    var YES = { yes: 1, yeah: 1, yep: 1, approve: 1, approved: 1, confirm: 1, confirmed: 1, ok: 1, okay: 1, "go ahead": 1, "1": 1 };
    var NO = { no: 1, nope: 1, deny: 1, denied: 1, reject: 1, stop: 1, cancel: 1, "2": 1 };
    if (YES[t] || ((words.yes || words.approve || words.approved || words.confirm) &&
        !(words.no || words.not || words.never || words.stop))) {
      if (words.no || words.not || words.never || words.stop || words.cancel)
        return (words.no || words.stop || words.cancel) ? "denied" : "unclear";
      return "approved";
    }
    if (NO[t] || words.no || words.deny || words.denied || words.reject || words.stop || words.cancel)
      return "denied";
    return "unclear";
  }

  function approvalScript(action, detail, amountUsd) {
    var n = Number(amountUsd || 0);
    if (n > SPEND_CAP_USD)
      return { ok: false, script: null,
        reason: "voice approval cannot authorise spend $" + n.toFixed(2) + " over cap $0.00 — refused, never asked" };
    return { ok: true, reason: "preview only — no call placed",
      script: DISCLOSURE + " I need your approval before I " + (action || "proceed") + ". " +
        (detail || "") + " Cost is zero dollars. Say yes or press 1 to approve. " +
        "Say no or press 2 to stop. I will not proceed without your yes." };
  }

  /* Ledger — mirrors ledger.py: claimed requires evidence, duplicate claimed
     sponsor blocked, totals per status and NEVER summed across statuses,
     discounts are not credits. */
  var LEDGER_STATUSES = ["offered", "pending", "gated", "claimed", "declined"];
  function ledgerAdd(entries, entry) {
    entry = entry || {};
    var sponsor = String(entry.sponsor || "").trim();
    var amount = Number(entry.amountUsd);
    var status = entry.status || "pending";
    var kind = entry.kind || "credit";
    if (!sponsor) return { ok: false, error: "sponsor/vendor required" };
    if (!isFinite(amount) || amount < 0) return { ok: false, error: "amount must be a number ≥ 0" };
    if (LEDGER_STATUSES.indexOf(status) === -1) return { ok: false, error: "bad status " + status };
    if (status === "claimed" && !String(entry.evidence || "").trim())
      return { ok: false, error: "claimed requires evidence (confirmation wording/id) — stays uncounted" };
    if (status === "claimed" && entries.some(function (e) {
        return e.sponsor.toLowerCase() === sponsor.toLowerCase() && e.status === "claimed"; }))
      return { ok: false, error: "duplicate claimed entry for " + sponsor + " — stopped" };
    var rec = { sponsor: sponsor, amountUsd: amount, status: status, kind: kind,
      evidence: String(entry.evidence || "").trim() || null, sample: true,
      ts: new Date().toISOString() };
    return { ok: true, entry: rec, entries: entries.concat([rec]) };
  }

  function ledgerTotals(entries) {
    var out = {};
    entries.forEach(function (e) {
      if (e.kind !== "credit") return; // discounts/free periods are not credits
      if (!out[e.status]) out[e.status] = { count: 0, amountUsd: 0 };
      out[e.status].count += 1;
      out[e.status].amountUsd += e.amountUsd;
    });
    return out; // per-status only; deliberately no grand total
  }

  function x402Quote(path, quantity) {
    var qty = Math.max(1, Math.floor(Number(quantity) || 1));
    var p = null;
    X402_CATALOGUE.forEach(function (x) { if (x.path === path) p = x; });
    if (!p) return { ok: false, error: "unknown resource: " + path };
    if (p.priceUsd == null)
      return { ok: true, free: true, status: 200, path: p.path, name: p.name,
        note: "Free discovery surface — no payment required." };
    var total = Math.round(p.priceUsd * qty * 100) / 100;
    return { ok: true, free: false, status: 402, path: p.path, name: p.name,
      priceStatus: p.status, quantity: qty, unitPriceUsd: p.priceUsd, totalUsd: total,
      accepts: [{ scheme: "exact", network: "base", maxAmountRequired: String(Math.round(total * 1e6)),
        resource: p.path, payTo: PAY_TO, asset: USDC_BASE, assetSymbol: "USDC",
        maxTimeoutSeconds: 60 }],
      note: "Sample 402 quote only — no payment taken in this prototype. " +
        (p.status === "provisional-price" ? "Price is provisional, pending Mike's ruling." : "") };
  }

  /* Demo trace chain (FNV-1a — illustrative, not cryptographic; the Python
     agent uses SHA-256 hash-chaining). */
  function fnv(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 0x01000193) >>> 0; }
    return ("0000000" + h.toString(16)).slice(-8);
  }
  function traceAppend(trace, event, detail) {
    var prev = trace.length ? trace[trace.length - 1].hash : "GENESIS";
    var rec = { ts: new Date().toISOString(), event: event, detail: detail || "", prev: prev };
    rec.hash = fnv(JSON.stringify(rec));
    return trace.concat([rec]);
  }
  function traceVerify(trace) {
    var prev = "GENESIS";
    for (var i = 0; i < trace.length; i++) {
      var r = trace[i];
      if (r.prev !== prev) return { ok: false, records: i, error: "prev mismatch" };
      var copy = { ts: r.ts, event: r.event, detail: r.detail, prev: r.prev };
      if (fnv(JSON.stringify(copy)) !== r.hash)
        return { ok: false, records: i, error: "hash mismatch" };
      prev = r.hash;
    }
    return { ok: true, records: trace.length, head: prev };
  }

  /* ---- Onboarding: one-click start + form -> starter plan/ledger ----
     Sample logic only. A plan is advice + a seeded ledger of offered/pending
     entries; it never claims, submits, or counts anything as held. */
  var ONBOARDING_VENDORS = [
    { id: "openai", vendor: "OpenAI", url: "https://platform.openai.com", amountUsd: 100,
      urgency: 1, status: "offered — claim pending (may be first 100 checked-in)",
      nextAction: "Claim first: check in, open billing/credits, screenshot any balance as evidence." },
    { id: "photon", vendor: "Photon", url: "https://photon.codes", amountUsd: 100,
      urgency: 2, status: "offered — claim pending",
      nextAction: "Claim at booth/link, verify balance in account, then wire approval messaging." },
    { id: "primitive", vendor: "Primitive", url: "https://primitive.dev", amountUsd: 500,
      urgency: 3, status: "offered — claim surface unverified, verify at booth",
      nextAction: "Verify the claim surface with a human at the booth before entering anything." },
    { id: "notte", vendor: "Notte", url: "https://notte.cc", amountUsd: 0,
      urgency: 4, status: "browser stack — verify your own account/balance",
      nextAction: "Confirm plan + balance in your account; this is the agent's browser, not a credit." }
  ];
  var ONBOARDING_GOALS = [
    { id: "claim-credits", label: "Claim sponsor/startup credits" },
    { id: "voice-approvals", label: "Voice/text approvals before any action" },
    { id: "evidence-ledger", label: "Evidence ledger — prove what's held" },
    { id: "x402-data", label: "Sell/buy agent data over x402" },
    { id: "team-onboarding", label: "Onboard my team / students" }
  ];

  function oneClickProfile() {
    return { name: "", org: "", entityType: "startup", stage: "hackathon",
      vendorIds: ["openai", "photon", "primitive"],
      goalIds: ["claim-credits", "voice-approvals", "evidence-ledger"],
      oneClick: true, sample: true };
  }

  function validateOnboarding(input) {
    input = input || {};
    var errors = [];
    var vendorIds = Array.isArray(input.vendorIds) ? input.vendorIds : [];
    var known = ONBOARDING_VENDORS.map(function (v) { return v.id; });
    vendorIds = vendorIds.filter(function (id) { return known.indexOf(id) !== -1; });
    if (!vendorIds.length) errors.push("pick at least one vendor");
    var goalIds = (Array.isArray(input.goalIds) ? input.goalIds : [])
      .filter(function (id) {
        return ONBOARDING_GOALS.some(function (g) { return g.id === id; }); });
    if (!goalIds.length) errors.push("pick at least one goal");
    /* Name/org are optional: one-click start must work with zero typing.
       Nothing here is sent anywhere — profile stays in the browser. */
    return { ok: !errors.length, errors: errors,
      profile: { name: String(input.name || "").trim().slice(0, 80),
        org: String(input.org || "").trim().slice(0, 120),
        entityType: ["startup", "nonprofit", "school", "individual", "other"]
          .indexOf(input.entityType) !== -1 ? input.entityType : "startup",
        stage: ["hackathon", "pre-seed", "seed", "operating", "classroom"]
          .indexOf(input.stage) !== -1 ? input.stage : "hackathon",
        vendorIds: vendorIds, goalIds: goalIds,
        oneClick: !!input.oneClick, sample: true } };
  }

  function buildStarterPlan(input) {
    var v = validateOnboarding(input);
    if (!v.ok) return { ok: false, errors: v.errors, sample: true, submitted: false };
    var p = v.profile;
    var chosen = ONBOARDING_VENDORS
      .filter(function (x) { return p.vendorIds.indexOf(x.id) !== -1; })
      .sort(function (a, b) { return a.urgency - b.urgency; });
    var steps = chosen.map(function (x, i) {
      return { order: i + 1, vendor: x.vendor, url: x.url, amountUsd: x.amountUsd,
        status: x.status, nextAction: x.nextAction,
        gate: "human approval required before submit; $0 spend cap; evidence required to count" };
    });
    if (p.goalIds.indexOf("voice-approvals") !== -1)
      steps.push({ order: steps.length + 1, vendor: "Voice approval", url: null,
        amountUsd: 0, status: "preview in browser — live call transport pending verification",
        nextAction: "Rehearse the approval conversation below; unclear never approves.",
        gate: "AI disclosure first; explicit yes only" });
    if (p.goalIds.indexOf("x402-data") !== -1)
      steps.push({ order: steps.length + 1, vendor: "x402 data layer", url: null,
        amountUsd: 0, status: "catalogue free; credits-endpoint prices provisional",
        nextAction: "Read /.well-known/x402 and llms.txt; quote before any payment.",
        gate: "receive-only wallet; personal data never for sale" });
    var offeredTotal = chosen.reduce(function (s, x) { return s + x.amountUsd; }, 0);
    var ledger = [];
    chosen.forEach(function (x) {
      if (x.amountUsd > 0) {
        var r = ledgerAdd(ledger, { sponsor: x.vendor, amountUsd: x.amountUsd,
          status: "pending", kind: "credit", evidence: "" });
        if (r.ok) ledger = r.entries;
      }
    });
    var who = p.name || "there";
    var orgBit = p.org ? " for " + p.org : "";
    return { ok: true, sample: true, submitted: false, profile: p, steps: steps,
      ledger: ledger, offeredTotalUsd: offeredTotal,
      headline: "Starter plan for " + who + orgBit + ": " + steps.length +
        " steps, $" + offeredTotal + " offered (sample, claim-pending — $0 held until evidenced).",
      note: "Plan only — nothing claimed, submitted, called, or paid. " +
        "Each claim still needs your approval and in-account evidence." };
  }

  /* ---- Voice agent conversation (browser preview) ----
     Pure turn logic so it is testable; the page wires SpeechRecognition /
     speechSynthesis around it. No telephony, no recording stored. */
  function voiceGreeting(profile) {
    var name = profile && profile.name ? " " + profile.name : "";
    return "Hi" + name + ", I'm Ask, an AI agent with Credits Concierge. " +
      "I can walk your starter plan and ask approval before any claim. " +
      "Cost is zero dollars and nothing is submitted without your explicit yes. " +
      "Say plan, approve, no, or help.";
  }
  function voiceTurn(transcript, context) {
    context = context || {};
    var t = String(transcript || "").toLowerCase();
    var decision = parseReply(transcript, context.dtmf || "");
    if (/\b(plan|start|onboard|begin)\b/.test(t))
      return { intent: "plan", decision: "unclear",
        say: context.planHeadline
          ? context.planHeadline + " Say approve to rehearse the approval gate, or no to stop."
          : "Tap Start in one click and I will build your starter plan. Nothing is claimed without evidence.",
        next: "await-approval" };
    if (/\b(help|what can you do|options)\b/.test(t))
      return { intent: "help", decision: "unclear",
        say: "Say plan to hear your starter plan, approve or press 1 to rehearse approval, " +
          "no or press 2 to stop. Unclear answers never approve anything.",
        next: "await-approval" };
    if (/\b(status|balance|held|claimed)\b/.test(t))
      return { intent: "status", decision: "unclear",
        say: "Honest status: sponsor credits are offered and claim-pending. " +
          "Zero dollars is counted as held until there is in-account evidence.",
        next: "await-approval" };
    if (decision === "approved")
      return { intent: "approval", decision: "approved",
        say: "Approved for this rehearsal. In a live run I would proceed only on the " +
          "allowlisted step, then bring back evidence. Nothing was submitted here.",
        next: "approved" };
    if (decision === "denied")
      return { intent: "approval", decision: "denied",
        say: "Understood. I stop here. The gate stays closed and nothing is submitted.",
        next: "stopped" };
    return { intent: "unclear", decision: "unclear",
      say: "I did not hear a clear yes, so I will not proceed. Say approve, or no to stop.",
      next: "await-approval" };
  }

  /* Natural voice selection: browsers ship very uneven TTS. Rank neural /
     natural / premium voices first, then known-good named voices, en-US,
     local service; penalise novelty/robotic voices. Pure + testable. */
  var VOICE_SETTINGS = { rate: 0.96, pitch: 1.02, volume: 1, lang: "en-US" };
  var VOICE_NAME_SCORES = [
    [/google us english/i, 90], [/microsoft (aria|jenny|guy|emma|brian).*natural/i, 95],
    [/microsoft (aria|jenny)/i, 80], [/\bsamantha\b/i, 85], [/\bava\b.*premium/i, 88],
    [/\b(zoe|allison|nicky|evan|nathan)\b.*(premium|enhanced)/i, 82],
    [/\b(siri|neural|natural|premium|enhanced)\b/i, 70],
    [/\b(zira|david|daniel|karen|moira|tessa|fiona)\b/i, 45],
    [/\b(compact|espeak|festival|robot|novelty|whisper|bells|organ|trinoids|zarvox)\b/i, -90]
  ];
  function scoreVoice(v) {
    if (!v || !v.name) return -999;
    var score = 0, lang = String(v.lang || "").replace("_", "-").toLowerCase();
    if (lang === "en-us") score += 40; else if (lang.indexOf("en") === 0) score += 18; else score -= 60;
    VOICE_NAME_SCORES.forEach(function (pair) { if (pair[0].test(v.name)) score += pair[1]; });
    if (v.localService) score += 6;
    if (v.default) score += 4;
    return score;
  }
  function rankVoices(voices) {
    return (voices || []).slice().sort(function (a, b) { return scoreVoice(b) - scoreVoice(a); });
  }
  function pickVoice(voices, preferredName) {
    var list = voices || [];
    if (preferredName) {
      var chosen = list.filter(function (v) { return v.name === preferredName; })[0];
      if (chosen) return chosen;
    }
    return rankVoices(list)[0] || null;
  }
  /* Split into sentence chunks so the synth breathes between thoughts
     instead of one flat robotic run-on. */
  function speechChunks(text) {
    var clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return [];
    var parts = clean.match(/[^.!?…]+[.!?…]+["')\]]*\s*|[^.!?…]+$/g) || [clean];
    var chunks = [], cur = "";
    parts.forEach(function (part) {
      part = part.trim();
      if (!part) return;
      if (cur && (cur.length + part.length > 160)) { chunks.push(cur); cur = part; }
      else cur = cur ? cur + " " + part : part;
    });
    if (cur) chunks.push(cur);
    return chunks;
  }

  function speechSupport(win) {
    win = win || {};
    return { recognition: !!(win.SpeechRecognition || win.webkitSpeechRecognition),
      synthesis: !!win.speechSynthesis };
  }


  /* ---- Tool hub: every hackathon tool, honest status, one place ----
     statusKind: live | submitted | built | pending | stub | unverified.
     "built" = code exists here/in repo, not a live external account.
     Nothing in this table counts credits as held. */
  var WIKI_URL = "https://muse.ai/s/credits-concierge-wiki-x0n6xmpxp9nizt/upDMkeV-bc0z6JlLyOjBkYogu-0tzNKO9PnVPyloMZg";
  var TOOL_HUB = [
    { id: "notte", name: "Notte", icon: "🖥", role: "Browser the agent drives — sessions, page actions, personas, vaults, functions",
      statusKind: "live", status: "LIVE, verified Dec 13: free plan, $29.98 balance, 1 real session run",
      detail: "Deep adapter in repo (sessions/page/personas/vaults/functions/search); payment command hard-blocked; dry-run by default, approval before claim/submit.",
      nextAction: "Run an approved claim flow and capture evidence; never enter a card.",
      appAnchor: "s1", links: [{ label: "notte.cc", href: "https://notte.cc" },
        { label: "Docs in repo", href: "https://github.com/AGIFutureFoundation/credits-concierge" }] },
    { id: "smol", name: "smol machines", icon: "📦", role: "Isolated microVM containment for the agent run",
      statusKind: "stub", status: "Integration stub — no live machine claimed yet",
      detail: "Guardrailed runner stub in repo: dry-run, $0 cap, approval gates, env keys only. Containment is designed, not yet provisioned.",
      nextAction: "Provision a machine at the booth, run the agent inside, capture the trace.",
      appAnchor: "toolhub", links: [{ label: "Hackathon", href: "https://builderbase.com/event/personal-agents-hackathon" }] },
    { id: "traceroot", name: "traceroot", icon: "🔍", role: "Traces + evals — prove what the agent did and refused",
      statusKind: "built", status: "Export built, account to verify: hash-chained trace → OTLP-style spans",
      detail: "Eval v2 6/6 vs v1 failures; 30/30 Python tests. Held-out bench reported separately, never blended.",
      nextAction: "Connect the traceroot workspace and upload a real trace.",
      appAnchor: "s6", links: [{ label: "Trace demo below", href: "/app/#s6" }] },
    { id: "photon", name: "Photon", icon: "💬", role: "Approval text/voice channel to the human before any claim",
      statusKind: "pending", status: "$100 credits offered per checked-in builder — claim pending, nothing sent",
      detail: "Approval flow built and rehearsed in browser voice preview; live Photon transport not wired or verified.",
      nextAction: "Claim at booth/link, verify balance in account, then wire messaging behind the approval gate.",
      appAnchor: "s5", links: [{ label: "photon.codes", href: "https://photon.codes" }] },
    { id: "primitive", name: "Primitive", icon: "🧱", role: "Agent-infrastructure credits",
      statusKind: "unverified", status: "$500 credits offered — claim surface unverified, verify at booth",
      detail: "Never faked: no claim route is entered until a human confirms the surface. Verify-only recipe in repo.",
      nextAction: "Confirm the claim surface with booth/resources, then claim legitimately with evidence.",
      appAnchor: "onboarding", links: [{ label: "primitive.dev", href: "https://primitive.dev" }] },
    { id: "openai", name: "OpenAI", icon: "🤖", role: "Agent reasoning + evals",
      statusKind: "pending", status: "$100 API credits offered (may be first 100 checked-in) — claim pending",
      detail: "Supported the hackathon. Planned use is reasoning/evals once credits are verified in platform billing.",
      nextAction: "Claim first (first-come risk), screenshot balance as evidence, log it in the ledger.",
      appAnchor: "onboarding", links: [{ label: "platform.openai.com", href: "https://platform.openai.com" }] },
    { id: "builderbase", name: "BuilderBase", icon: "🏗", role: "Hackathon platform — submission, resources, demos",
      statusKind: "submitted", status: "SUBMITTED Dec 13, 11:42 PT; edits until 17:00 PT, demos 18:30 PT",
      detail: "Demo URL points at builderspace.tech/go. Bench result left blank until actually run — never invented.",
      nextAction: "Final factual edit before 17:00; demo at 18:30 from /go + /app.",
      appAnchor: "demo-tour", links: [{ label: "Hackathon", href: "https://builderbase.com/event/personal-agents-hackathon" }] },
    { id: "voice", name: "Voice agents", icon: "🎙", role: "AI-disclosed voice approval + Ask Humanity voice chore agent",
      statusKind: "built", status: "Browser voice preview live on this page; live phone transport pending verification",
      detail: "Yes/press 1, no/press 2, unclear never approves, negation-safe parser, hash-chained transcript. Proposed transport: Photon/LiveKit, Deepgram STT, Cartesia TTS — proposed, not live.",
      nextAction: "Verify Photon/LiveKit channel + number, then wire transport behind the existing parser/gates.",
      appAnchor: "s5", links: [{ label: "Talk to it", href: "/app/#s5" }] },
    { id: "x402", name: "x402 data layer", icon: "💸", role: "Agent-to-agent data priced per call, USDC on Base",
      statusKind: "built", status: "Catalogue/llms.txt/agent card free; paid routes priced, credits prices provisional",
      detail: "Receive-only payTo wallet, never signs or moves funds. Personal data never for sale. Quote on this page is a sample 402 — no payment taken.",
      nextAction: "Mike rules on provisional credits prices; wire live backends behind paid routes.",
      appAnchor: "s4", links: [{ label: "/.well-known/x402", href: "/.well-known/x402" },
        { label: "/llms.txt", href: "/llms.txt" }] },
    { id: "bench", name: "Bench + eval", icon: "📏", role: "personal-agent-bench + guardrail evals — self-improvement evidence",
      statusKind: "built", status: "Eval v2 6/6, 30/30 Python + JS tests; held-out bench releases 15:45 PT Dec 13",
      detail: "Public and held-out results reported separately. No bench score is claimed until a run actually happens.",
      nextAction: "Run held-out tasks at 15:45, record the real result, edit BuilderBase before 17:00 only if factual.",
      appAnchor: "s6", links: [{ label: "GitHub repo", href: "https://github.com/AGIFutureFoundation/credits-concierge" }] },
    { id: "github", name: "GitHub — open source", icon: "🐙", role: "Code, docs, recipes, tests (MIT code, CC BY 4.0 docs/data)",
      statusKind: "live", status: "Public repo live: AGIFutureFoundation/credits-concierge",
      detail: "Stdlib Python agent, Notte deep adapter, voice, vendors, x402 server, evals. This page's logic mirrors the Python guardrails.",
      nextAction: "Push the latest package; keep README status honest per vendor.",
      appAnchor: "toolhub", links: [{ label: "Repo", href: "https://github.com/AGIFutureFoundation/credits-concierge" }] },
    { id: "wiki", name: "Project wiki", icon: "📚", role: "Status board, criteria, stack, credits, checklist, countdown",
      statusKind: "live", status: "Live shared wiki (demo/status surface)",
      detail: "The human-readable companion to /go (QR landing) and /app (working prototype).",
      nextAction: "Keep wiki, /go and BuilderBase telling the same honest status.",
      appAnchor: "toolhub", links: [{ label: "Open wiki", href: WIKI_URL }] }
  ];

  function hubSummary(tools) {
    var counts = {};
    (tools || TOOL_HUB).forEach(function (t) {
      counts[t.statusKind] = (counts[t.statusKind] || 0) + 1; });
    return { total: (tools || TOOL_HUB).length, byKind: counts,
      note: "Live/submitted/built are evidenced or in-repo; pending/stub/unverified are labelled, never counted as held." };
  }
  function toolById(id) {
    var found = null;
    TOOL_HUB.forEach(function (t) { if (t.id === id) found = t; });
    return found;
  }

  /* Integration checklist: evidenced items start done; user-ticked items are
     self-reported rehearsal only — a tick is NOT evidence and counts nothing. */
  var CHECKLIST = [
    { id: "notte-live", label: "Notte account live + balance verified ($29.98, Dec 13)", tool: "notte", evidenced: true },
    { id: "builderbase-submitted", label: "BuilderBase submission in (11:42 PT Dec 13)", tool: "builderbase", evidenced: true },
    { id: "go-app-live", label: "/go QR landing + /app prototype live", tool: "github", evidenced: true },
    { id: "tests-green", label: "Guardrail/voice/ledger tests green (30/30 Python, JS suite)", tool: "bench", evidenced: true },
    { id: "claim-openai", label: "Claim OpenAI $100 + screenshot balance as evidence", tool: "openai", evidenced: false },
    { id: "claim-photon", label: "Claim Photon $100 + verify balance in account", tool: "photon", evidenced: false },
    { id: "verify-primitive", label: "Verify Primitive $500 claim surface at booth, then claim", tool: "primitive", evidenced: false },
    { id: "provision-smol", label: "Provision smol machine, run agent inside, capture trace", tool: "smol", evidenced: false },
    { id: "connect-traceroot", label: "Connect traceroot workspace, upload a real trace", tool: "traceroot", evidenced: false },
    { id: "voice-transport", label: "Verify Photon/LiveKit voice transport + number", tool: "voice", evidenced: false },
    { id: "heldout-bench", label: "Run held-out bench (15:45 PT), record real result separately", tool: "bench", evidenced: false },
    { id: "final-edit", label: "Final factual BuilderBase edit before 17:00 PT freeze", tool: "builderbase", evidenced: false },
    { id: "x402-prices", label: "Mike rules on provisional x402 credits prices", tool: "x402", evidenced: false }
  ];
  function checklistState(ticked) {
    ticked = ticked || {};
    var items = CHECKLIST.map(function (c) {
      return { id: c.id, label: c.label, tool: c.tool, evidenced: c.evidenced,
        done: c.evidenced || !!ticked[c.id],
        source: c.evidenced ? "evidenced" : (ticked[c.id] ? "self-reported (not evidence)" : "open") };
    });
    var done = items.filter(function (i) { return i.done; }).length;
    return { items: items, done: done, total: items.length,
      evidencedDone: items.filter(function (i) { return i.evidenced; }).length,
      note: "Ticks are rehearsal notes in your browser only — they never count credits as held." };
  }

  /* Guided demo tour: narration + where to look + optional sample action.
     Actions run the page's own sample logic only; nothing is submitted. */
  var DEMO_TOUR = [
    { id: "hook", anchor: "toolhub", title: "The hook — $700 offered, $0 held",
      say: "Every builder here is offered $700 in sponsor credits. My agent collects them — and its best feature is what it refuses to do. Honest status: offered and claim-pending, zero counted as held.",
      action: null },
    { id: "onboard", anchor: "onboarding", title: "One-click onboarding",
      say: "One click builds a starter plan ranked by urgency — OpenAI first, it may be first-100 — and seeds a pending-only ledger.",
      action: "one-click" },
    { id: "guardrail", anchor: "s1", title: "Guardrails refuse",
      say: "Allowlist, hard $0 cap, approval gate, evidence rule — in code, not in a prompt. Watch it stop and ask.",
      action: "guardrail-check" },
    { id: "approval", anchor: "s2", title: "Approval gate",
      say: "Unclear never approves. 'Yes but no' is a no. Only an explicit yes unlocks the gate — and still nothing submits from this page.",
      action: null },
    { id: "voice", anchor: "s5", title: "Voice approval",
      say: "AI disclosure first, zero cost stated, yes or press 1, no or press 2. Browser preview today; live phone transport is pending verification — we say so.",
      action: "voice-greeting" },
    { id: "ledger", anchor: "s3", title: "Evidence ledger",
      say: "Claimed requires confirmation evidence. Totals per status, never summed. Discounts are not credits.",
      action: null },
    { id: "x402", anchor: "s4", title: "x402 close",
      say: "The data layer prices per call in USDC on Base, receive-only wallet, personal data never for sale. Credits prices are provisional.",
      action: "x402-quote" },
    { id: "trace", anchor: "s6", title: "Trace + eval evidence",
      say: "Every step hash-chains; eval v2 is 6/6 and tests are green. Held-out bench is reported separately — only numbers actually run.",
      action: "verify-trace" },
    { id: "close", anchor: "checklist", title: "Close — trust by refusal",
      say: "An agent you can trust with accounts because it cannot spend. The checklist shows exactly what is evidenced and what is still open.",
      action: null }
  ];
  function tourStep(index) {
    var i = Math.max(0, Math.min(DEMO_TOUR.length - 1, Math.floor(Number(index) || 0)));
    return { index: i, total: DEMO_TOUR.length, step: DEMO_TOUR[i],
      first: i === 0, last: i === DEMO_TOUR.length - 1 };
  }


  /* ---- 500+ register: free teaser search + guided founder flow + A2A tiers ----
     window.CC_REGISTER (register-data.js) ships FREE fields only. Paid fields
     (apply routes/gates/evidence) are never in the static bundle; the paid
     x402 endpoints serve them after payment. No eligibility is guaranteed. */
  var TIERS = {
    free: { priceUsd: 0, includes: ["catalogue/llms/agent card", "register teaser search (capped)",
      "guided checklist template", "one-click starter plan"],
      excludes: ["apply routes", "gates", "evidence notes", "arbitrage signals", "ledger export"] },
    paid: { settlement: "x402 USDC on Base per call; credits prices provisional pending Mike",
      includes: ["deep verification", "apply routes + gates + evidence", "arbitrage signals",
        "ledger export"], never: ["personal/contact data", "credentials", "guaranteed credits"] },
    arbitrageRule: "Agents may buy signals and resell analysis; provenance+date travel with records; provider terms always."
  };
  function registerSearch(bundle, query, kind, status) {
    var recs = (bundle && bundle.records) || [];
    var q = String(query || "").toLowerCase();
    var hits = recs.filter(function (r) {
      return (!q || r.n.toLowerCase().indexOf(q) !== -1 || r.c.toLowerCase().indexOf(q) !== -1) &&
        (!kind || r.k === kind) && (!status || r.s === status); });
    return { tier: "free", totalMatches: hits.length, returned: Math.min(10, hits.length),
      capped: hits.length > 10, results: hits.slice(0, 10),
      note: "Free teaser: name/category/kind/status only. Recheck on provider site before applying; $0 counted until evidenced." };
  }
  function founderChecklist(rec) {
    var steps = ["Confirm eligibility on the provider's own site (terms change)",
      "Confirm your applicant entity is a real legal entity you control",
      "Prepare evidence capture (confirmation wording/screenshot) for the ledger",
      "Stop at card/password/signature/EIN/payment gates for human approval — $0 cap"];
    if (rec && !rec.u) steps.unshift("No verified apply link in register — find the route on the provider site first (paid tier shows recorded routes/gates)");
    if (rec && rec.s === "to verify") steps.unshift("Status is 'to verify' — recheck this programme is live before investing time");
    if (rec && rec.s === "ineligible (per source)") steps.unshift("Register marks this ineligible for our entities — check your own fit before proceeding");
    return steps;
  }
  function guidedMatches(bundle, profile) {
    profile = profile || {};
    var terms = (profile.goals || []).concat([profile.entity || "", profile.stage || ""])
      .join(" ").toLowerCase().split(/[^a-z]+/).filter(function (w) { return w.length > 3; });
    var recs = ((bundle && bundle.records) || []).map(function (r) {
      var hay = (r.n + " " + r.c + " " + r.k).toLowerCase();
      var score = terms.reduce(function (a, t) { return a + (hay.indexOf(t) !== -1 ? 1 : 0); }, 0);
      if (r.u) score += 1; if (r.src > 1) score += 1;
      if (r.s === "ineligible (per source)" || r.s === "excluded") score -= 5;
      return { rec: r, score: score }; })
      .filter(function (x) { return x.score > 0; })
      .sort(function (a, b) { return b.score - a.score; }).slice(0, 10);
    return { matches: recs, note: "Ranked teaser matches only — not eligibility. Paid tier unlocks routes/gates/evidence per record." };
  }

  /* Promo AGENTS: hackathon free 30-day paid-tier access (client-side) */
  var PROMO = { code: "AGENTS", days: 30, audience: "Personal Agents Hackathon users",
    unlocks: ["paid-tier register depth in app (uncapped search, checklists, guided matches)",
      "x402 paid endpoints quoted $0 during promo (sample, no payment taken)"] };
  function redeemPromo(code, nowMs) {
    if (String(code||"").trim().toUpperCase() !== PROMO.code)
      return { ok:false, error:"Invalid promo code." };
    var start = Number(nowMs) || Date.now();
    return { ok:true, code:PROMO.code, tier:"paid (promo)", startedAt:start,
      expiresAt:start + PROMO.days*24*60*60*1000, days:PROMO.days,
      note:"Free 30-day hackathon access. Promo unlock in this browser only; no payment, no credits guaranteed." };
  }
  function promoStatus(record, nowMs) {
    if (!record || record.code !== PROMO.code) return { active:false, tier:"free" };
    var now = Number(nowMs) || Date.now();
    var active = now < record.expiresAt;
    return { active:active, tier: active ? "paid (promo)" : "free",
      expiresAt:record.expiresAt, daysLeft: active ? Math.ceil((record.expiresAt-now)/86400000) : 0 };
  }
  function registerSearchTier(bundle,q,kind,status,promoRecord,nowMs){
    var st=promoStatus(promoRecord,nowMs), r=registerSearch(bundle,q,kind,status);
    if(!st.active) return r;
    var recs=(bundle&&bundle.records)||[], qq=String(q||"").toLowerCase();
    var hits=recs.filter(function(x){return (!qq||x.n.toLowerCase().indexOf(qq)!==-1||x.c.toLowerCase().indexOf(qq)!==-1)&&(!kind||x.k===kind)&&(!status||x.s===status);});
    return { tier:"paid (promo)", totalMatches:hits.length, returned:Math.min(50,hits.length),
      capped:hits.length>50, results:hits.slice(0,50),
      note:"Promo paid tier: uncapped to 50 + checklists. Apply routes served by paid x402 backend when live; recheck provider site." };
  }

  var api = { PROMO:PROMO, redeemPromo:redeemPromo, promoStatus:promoStatus, registerSearchTier:registerSearchTier, SPEND_CAP_USD: SPEND_CAP_USD, ALLOWLIST: ALLOWLIST, APPROVAL_GATES: APPROVAL_GATES,
    PAY_TO: PAY_TO, SAMPLE_VENDORS: SAMPLE_VENDORS, X402_CATALOGUE: X402_CATALOGUE,
    LEDGER_STATUSES: LEDGER_STATUSES, checkUrl: checkUrl, checkSpend: checkSpend, gate: gate,
    guardrailCheck: guardrailCheck, parseReply: parseReply, approvalScript: approvalScript,
    ledgerAdd: ledgerAdd, ledgerTotals: ledgerTotals, x402Quote: x402Quote,
    traceAppend: traceAppend, traceVerify: traceVerify,
    ONBOARDING_VENDORS: ONBOARDING_VENDORS, ONBOARDING_GOALS: ONBOARDING_GOALS,
    oneClickProfile: oneClickProfile, validateOnboarding: validateOnboarding,
    buildStarterPlan: buildStarterPlan, voiceGreeting: voiceGreeting,
    voiceTurn: voiceTurn, speechSupport: speechSupport, VOICE_SETTINGS: VOICE_SETTINGS,
    scoreVoice: scoreVoice, rankVoices: rankVoices, pickVoice: pickVoice, speechChunks: speechChunks,
    WIKI_URL: WIKI_URL, TOOL_HUB: TOOL_HUB, hubSummary: hubSummary, toolById: toolById,
    CHECKLIST: CHECKLIST, checklistState: checklistState, TIERS: TIERS,
    registerSearch: registerSearch, founderChecklist: founderChecklist, guidedMatches: guidedMatches,
    DEMO_TOUR: DEMO_TOUR, tourStep: tourStep };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.CreditsConcierge = api;
})(typeof window !== "undefined" ? window : globalThis);
