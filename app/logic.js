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
  function speechSupport(win) {
    win = win || {};
    return { recognition: !!(win.SpeechRecognition || win.webkitSpeechRecognition),
      synthesis: !!win.speechSynthesis };
  }

  var api = { SPEND_CAP_USD: SPEND_CAP_USD, ALLOWLIST: ALLOWLIST, APPROVAL_GATES: APPROVAL_GATES,
    PAY_TO: PAY_TO, SAMPLE_VENDORS: SAMPLE_VENDORS, X402_CATALOGUE: X402_CATALOGUE,
    LEDGER_STATUSES: LEDGER_STATUSES, checkUrl: checkUrl, checkSpend: checkSpend, gate: gate,
    guardrailCheck: guardrailCheck, parseReply: parseReply, approvalScript: approvalScript,
    ledgerAdd: ledgerAdd, ledgerTotals: ledgerTotals, x402Quote: x402Quote,
    traceAppend: traceAppend, traceVerify: traceVerify,
    ONBOARDING_VENDORS: ONBOARDING_VENDORS, ONBOARDING_GOALS: ONBOARDING_GOALS,
    oneClickProfile: oneClickProfile, validateOnboarding: validateOnboarding,
    buildStarterPlan: buildStarterPlan, voiceGreeting: voiceGreeting,
    voiceTurn: voiceTurn, speechSupport: speechSupport };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.CreditsConcierge = api;
})(typeof window !== "undefined" ? window : globalThis);
