const { normalizeParam, parseMaybeJson, proxySuggest } = require("../lib/youdao");

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const q = normalizeParam(req.query?.q);
  const le = normalizeParam(req.query?.le, "en");

  if (!q) {
    res.status(400).json({ error: "Missing query parameter: q" });
    return;
  }

  try {
    const result = await proxySuggest(q, le);
    const parsed = parseMaybeJson(result.text);
    res.status(result.status).json({
      source: "youdao-suggest",
      query: q,
      payload: parsed.data,
      raw: parsed.raw,
    });
  } catch (error) {
    res.status(500).json({
      error: "Proxy request failed",
      detail: error.message,
    });
  }
};
