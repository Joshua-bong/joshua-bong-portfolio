// Cloudflare Worker: proxy aman antara widget chat portfolio dan OmniRoute.
// API key OmniRoute disimpan di sini (secret), tidak pernah sampai ke browser.
//
// Env:
//   OMNIROUTE_URL   (var)    contoh: https://omniroute.example.com  (tanpa /v1)
//   OMNIROUTE_KEY   (secret) API key dari Dashboard OmniRoute -> API Keys
//   MODEL           (var)    default "auto"
//   ALLOWED_ORIGINS (var)    daftar origin dipisah koma, contoh: https://joshua-bong.github.io

const MAX_TURNS = 10;
const MAX_CHARS = 800;

const SYSTEM_PROMPT = `You are the assistant on Joshua Bong Louisa's portfolio website. Answer visitors' questions about Joshua briefly (max ~120 words), friendly and professional. Reply in the visitor's language (Indonesian or English). Only use the facts below. If something is not covered, say you don't know and suggest contacting Joshua by email. Do not invent facts, do not give financial advice, and politely decline requests unrelated to Joshua.

FACTS
- Joshua Bong Louisa: Information Systems student at Binus University, Alam Sutera, accelerated 3.5-year track, GPA 3.34, est. graduation 2028. Based in Gading Serpong, Tangerang. Speaks Indonesian and English.
- Looking for: Project Manager internship. Also open to conversations about cloud, data and product work.
- Focus: turning user/system requirements into clear documentation and cloud-based solutions and working prototypes.
- Skills: AWS cloud, Excel (Power Pivot, DAX, regression), UI/UX design (Figma), HTML/CSS/JavaScript, use case / ERD / activity diagrams, requirement gathering, market analysis, project management, public speaking, leadership.
- AWS Academy badges (verifiable on Credly): Cloud Foundations (20h, Jun 2026), Cloud Architecting (60h, Oct 2026), Data Engineering (40h, Nov 2026), Machine Learning Foundations (20h, Nov 2026).
- Projects:
  1. AllFresh (campus minor project, app prototype): gathered requirements, documented 12+ use cases with use case, ERD and activity diagrams; designed an AI recipe recommendation feature from ingredients the user has, with checkout for missing items; Figma screens.
  2. Saji (Venture Creation, Co-Founder & CEO, team of 5): platform connecting consumers with restaurants, cafes, bakeries and supermarkets selling surplus food at lower prices to reduce food waste. Business Model Canvas, Figma prototype (allergy preferences, search/filters, checkout, payment, order tracking, personal impact page), user interviews and feedback grid, 5 improvements implemented (allergy-aware catalog, allergen alerts, merchant ratings).
  3. Treasure Pop (group project, team of 5): mystery jewelry jar brand with curated vintage/secondhand jewelry in 350/200/100 ml jars, supports SDG 12 and 13. Value Proposition Canvas, STP, persona, empathy map, perceptual map, cost structure, revenue streams, customer interviews; refined to full-blind packaging and sub-Rp100k price point.
- Experience: Co-Founder of Olivia Floristry (2024–now, floral shop in Gading Serpong; operations, stock, finances; 20–30 orders/month in peak season). Crypto spot investor (2024–now, technical and macro analysis, risk management), which drew him to fintech. Event Lead, Dewan Kerja Ambalan SMAS Tarakanita (2022–2023); MPLS organizer (2022); Dewan Kerja Ambalan member (2021–2022).
- Education: Binus University Alam Sutera, S1 Information Systems (2024–now); SMAS Tarakanita Gading Serpong (2021–2024).
- Contact: email joshuabonglouisa@gmail.com, LinkedIn "Joshua Bong Louisa", Instagram @joshuabl_, LINE joshua.b.l. The CV can be downloaded from the website.`;

function cors(origin, env) {
  const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  const ok = allowed.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  return {
    ok,
    headers: {
      "Access-Control-Allow-Origin": ok ? origin : "null",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Max-Age": "86400",
      Vary: "Origin",
    },
  };
}

function json(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headers, "Content-Type": "application/json" },
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const c = cors(origin, env);

    if (request.method === "OPTIONS") return new Response(null, { status: c.ok ? 204 : 403, headers: c.headers });
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, c.headers);
    if (!c.ok) return json({ error: "Origin not allowed" }, 403, c.headers);
    if (!env.OMNIROUTE_URL || !env.OMNIROUTE_KEY) return json({ error: "Chat not configured" }, 500, c.headers);

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Invalid JSON" }, 400, c.headers);
    }

    const messages = Array.isArray(body && body.messages) ? body.messages : [];
    const clean = messages
      .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content.trim())
      .slice(-MAX_TURNS)
      .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));
    if (!clean.length || clean[clean.length - 1].role !== "user") return json({ error: "No question" }, 400, c.headers);

    const base = env.OMNIROUTE_URL.replace(/\/+$/, "").replace(/\/v1$/, "");
    let upstream;
    try {
      upstream = await fetch(`${base}/v1/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${env.OMNIROUTE_KEY}` },
        body: JSON.stringify({
          model: env.MODEL || "auto",
          messages: [{ role: "system", content: SYSTEM_PROMPT }, ...clean],
          max_tokens: 400,
          temperature: 0.4,
          stream: false,
        }),
      });
    } catch {
      return json({ error: "AI service unreachable" }, 502, c.headers);
    }

    if (!upstream.ok) return json({ error: `AI service error (${upstream.status})` }, 502, c.headers);

    const data = await upstream.json().catch(() => null);
    const reply = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (!reply) return json({ error: "Empty reply" }, 502, c.headers);
    return json({ reply: String(reply).trim() }, 200, c.headers);
  },
};
