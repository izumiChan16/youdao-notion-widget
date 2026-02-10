const { URL } = require("url");

function parseMaybeJson(text) {
  try {
    return { data: JSON.parse(text), raw: null };
  } catch {
    return { data: null, raw: text };
  }
}

function normalizeParam(value, fallback = "") {
  if (Array.isArray(value)) return String(value[0] || fallback).trim();
  if (value === undefined || value === null) return String(fallback).trim();
  return String(value).trim();
}

async function proxySuggest(q, le = "en") {
  const url = new URL("https://dict.youdao.com/suggest");
  url.searchParams.set("num", "5");
  url.searchParams.set("ver", "3.0");
  url.searchParams.set("doctype", "json");
  url.searchParams.set("cache", "false");
  url.searchParams.set("le", le);
  url.searchParams.set("q", q);

  const response = await fetch(url, {
    headers: {
      Accept: "application/json, text/plain, */*",
      Origin: "https://www.youdao.com",
      Referer: "https://www.youdao.com/",
    },
  });

  const text = await response.text();
  return { status: response.status, text };
}

async function proxyDict(q, le = "en") {
  const url = new URL("https://dict.youdao.com/jsonapi_s");
  url.searchParams.set("doctype", "json");
  url.searchParams.set("jsonversion", "4");

  const form = new URLSearchParams();
  form.set("q", q);
  form.set("le", le);
  form.set("t", "8");
  form.set("client", "web");
  form.set("keyfrom", "webdict");

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Accept: "application/json, text/plain, */*",
      "Content-Type": "application/x-www-form-urlencoded",
      Origin: "https://www.youdao.com",
      Referer: "https://www.youdao.com/",
    },
    body: form,
  });

  const text = await response.text();
  return { status: response.status, text };
}

module.exports = {
  normalizeParam,
  parseMaybeJson,
  proxySuggest,
  proxyDict,
};
