const queryInput = document.getElementById("queryInput");
const searchBtn = document.getElementById("searchBtn");
const suggestList = document.getElementById("suggestList");

const wordTitle = document.getElementById("wordTitle");
const ukPhonetic = document.getElementById("ukPhonetic");
const usPhonetic = document.getElementById("usPhonetic");

const tabButtons = Array.from(document.querySelectorAll(".tab-btn"));
const simplePanel = document.getElementById("simplePanel");
const collinsPanel = document.getElementById("collinsPanel");

const senseList = document.getElementById("senseList");
const examTags = document.getElementById("examTags");
const wordForms = document.getElementById("wordForms");

const collinsHeadword = document.getElementById("collinsHeadword");
const collinsPhonetic = document.getElementById("collinsPhonetic");
const collinsStars = document.getElementById("collinsStars");
const collinsCet = document.getElementById("collinsCet");
const collinsList = document.getElementById("collinsList");
const collinsSource = document.getElementById("collinsSource");

let suggestTimer = null;
let suggestToken = 0;
let activeTab = "simple";
let latestPayload = null;

function stripHtml(input) {
  if (!input) return "";
  return String(input).replace(/<\/?[a-zA-Z][^>]*>/g, "").trim();
}

function toArray(input) {
  return Array.isArray(input) ? input : [];
}

function pickWordNode(payload) {
  if (!payload || typeof payload !== "object") return null;

  const ecWord = payload.ec?.word;
  if (Array.isArray(ecWord)) return ecWord[0] || null;
  if (ecWord && typeof ecWord === "object") return ecWord;

  const ceWord = payload.ce?.word;
  if (Array.isArray(ceWord)) return ceWord[0] || null;
  if (ceWord && typeof ceWord === "object") return ceWord;

  return null;
}

function extractSimpleExplains(wordNode) {
  return toArray(wordNode?.trs)
    .map((item) => {
      if (item?.tran || item?.pos) {
        return {
          pos: stripHtml(item?.pos || ""),
          tran: stripHtml(item?.tran || ""),
        };
      }

      const tr = item?.tr?.[0];
      const nested = tr?.l?.i?.[0];
      const plain = tr?.i?.[0];
      const tran = stripHtml(nested || plain || "");
      if (!tran) return null;

      return {
        pos: stripHtml(item?.pos || tr?.pos || ""),
        tran,
      };
    })
    .filter((item) => item && item.tran);
}

function extractSimpleFallback(payload) {
  const ecWebTrans = toArray(payload?.ec?.web_trans);
  if (ecWebTrans.length) {
    return ecWebTrans
      .map((line) => ({
        pos: "",
        tran: stripHtml(line),
      }))
      .filter((item) => item.tran);
  }

  const rows = toArray(payload?.web_trans?.["web-translation"]);
  return rows
    .slice(0, 3)
    .map((item) => {
      const first = toArray(item?.trans)[0];
      return {
        pos: "",
        tran: stripHtml(first?.value || item?.key || ""),
      };
    })
    .filter((item) => item.tran);
}

function extractForms(wordNode) {
  return toArray(wordNode?.wfs)
    .map((item) => item?.wf)
    .filter(Boolean)
    .map((wf) => ({ label: wf.name || "", value: wf.value || "" }))
    .filter((wf) => wf.label && wf.value);
}

function normalizeSentences(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  return [raw];
}

function parseCollins(payload) {
  const collinsEntry = payload?.collins?.collins_entries?.[0];
  if (!collinsEntry) return null;

  const headword = stripHtml(collinsEntry.headword || payload?.meta?.input || payload?.input || "");
  const phonetic = stripHtml(collinsEntry.phonetic || "");
  const starCount = Number.parseInt(collinsEntry.star || "0", 10);
  const stars = Number.isFinite(starCount) && starCount > 0 ? "★".repeat(Math.min(starCount, 5)) : "";
  const cet = stripHtml(collinsEntry?.basic_entries?.basic_entry?.[0]?.cet || "");

  const items = toArray(collinsEntry?.entries?.entry)
    .map((entry, index) => {
      const tranNode = toArray(entry?.tran_entry)[0] || entry?.tran_entry || {};
      const pos = stripHtml(tranNode?.pos_entry?.pos || "");
      const tran = stripHtml(tranNode?.tran || "");
      const extra = stripHtml(tranNode?.box_extra || "");
      const examples = normalizeSentences(tranNode?.exam_sents?.sent)
        .map((sent) => ({
          en: stripHtml(sent?.eng_sent || ""),
          zh: stripHtml(sent?.chn_sent || ""),
        }))
        .filter((sent) => sent.en || sent.zh);

      return {
        no: index + 1,
        pos,
        tran,
        extra,
        examples,
      };
    })
    .filter((item) => item.tran || item.examples.length);

  const sourceName = stripHtml(payload?.ec?.source?.name || "柯林斯英汉双解大词典");
  const examLine = toArray(payload?.ec?.exam_type).join("/");

  return {
    headword,
    phonetic,
    stars,
    cet,
    items,
    sourceName,
    examLine,
  };
}

function setActiveTab(tab) {
  activeTab = tab;
  tabButtons.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tab);
  });
  simplePanel.classList.toggle("hidden", tab !== "simple");
  collinsPanel.classList.toggle("hidden", tab !== "collins");
}

function renderHeader(payload, queryWord) {
  const wordNode = pickWordNode(payload);
  const title =
    wordNode?.["return-phrase"] ||
    wordNode?.return_phrase ||
    payload?.meta?.input ||
    payload?.input ||
    queryWord;
  wordTitle.textContent = title;

  const uk = stripHtml(wordNode?.ukphone || "-");
  const us = stripHtml(wordNode?.usphone || "-");
  ukPhonetic.textContent = `英 / ${uk} /`;
  usPhonetic.textContent = `美 / ${us} /`;
}

function renderSimple(payload) {
  const wordNode = pickWordNode(payload);
  const explains = extractSimpleExplains(wordNode);
  const rows = explains.length ? explains : extractSimpleFallback(payload);

  if (!rows.length) {
    senseList.innerHTML = `<div class="sense-item muted">暂无简明释义，建议尝试其他词。</div>`;
  } else {
    senseList.innerHTML = rows
      .map(
        (item) =>
          `<div class="sense-item"><span class="sense-pos">${stripHtml(item.pos || "")}</span><span>${stripHtml(
            item.tran || ""
          )}</span></div>`
      )
      .join("");
  }

  const tags = toArray(payload?.ec?.exam_type || wordNode?.exam_type).filter(Boolean);
  examTags.innerHTML = tags.map((tag) => `<span>${tag}</span>`).join("");

  const forms = extractForms(wordNode);
  wordForms.innerHTML = forms
    .map((item) => `<div class="form-item"><span>${item.label}</span><span class="form-value">${item.value}</span></div>`)
    .join("");
}

function renderCollins(payload) {
  const collins = parseCollins(payload);
  if (!collins) {
    collinsHeadword.textContent = "";
    collinsPhonetic.textContent = "";
    collinsStars.textContent = "";
    collinsCet.textContent = "";
    collinsList.innerHTML = `<div class="sense-item muted">暂无柯林斯词典内容。</div>`;
    collinsSource.textContent = "";
    return;
  }

  collinsHeadword.textContent = collins.headword;
  collinsPhonetic.textContent = collins.phonetic ? `/ ${collins.phonetic} /` : "";
  collinsStars.textContent = collins.stars;
  collinsCet.textContent = collins.cet;

  if (!collins.items.length) {
    collinsList.innerHTML = `<div class="sense-item muted">暂无柯林斯词典内容。</div>`;
  } else {
    collinsList.innerHTML = collins.items
      .map((item) => {
        const examplesHtml = item.examples.length
          ? `<div class="collins-examples">${item.examples
              .map(
                (example) => `
                <div class="collins-example-en">${example.en}</div>
                <div class="collins-example-zh">${example.zh}</div>
              `
              )
              .join("")}</div>`
          : "";
        const posHtml = item.pos ? `<span class="collins-pos">[${item.pos}]</span>` : "";
        const extraHtml = item.extra ? ` ${item.extra}` : "";
        return `
          <div class="collins-item">
            <div class="collins-def">
              <span class="collins-no">${item.no}.</span>${posHtml}${item.tran}${extraHtml}
            </div>
            ${examplesHtml}
          </div>
        `;
      })
      .join("");
  }

  const sourceLines = [`以上来源于：${collins.sourceName}`];
  if (collins.examLine) sourceLines.push(collins.examLine);
  collinsSource.innerHTML = sourceLines.map((line) => `<div>${line}</div>`).join("");
}

function renderSuggest(entries) {
  const list = toArray(entries).slice(0, 5);
  if (!list.length) {
    suggestList.classList.add("hidden");
    suggestList.innerHTML = "";
    return;
  }

  suggestList.innerHTML = list
    .map((item) => {
      const word = stripHtml(item?.entry || "");
      const explain = stripHtml(item?.explain || "");
      return `
        <button class="suggest-item" type="button" data-word="${word.replace(/"/g, "&quot;")}">
          <span class="suggest-word">${word}</span>
          <span class="suggest-explain">${explain}</span>
        </button>
      `;
    })
    .join("");

  suggestList.classList.remove("hidden");
}

function renderAll(payload, queryWord) {
  latestPayload = payload;
  renderHeader(payload, queryWord);
  renderSimple(payload);
  renderCollins(payload);
}

async function fetchDict(word) {
  const q = String(word || "").trim();
  if (!q) return;

  searchBtn.disabled = true;

  try {
    const response = await fetch(`/api/dict?q=${encodeURIComponent(q)}&le=en`);
    const data = await response.json();
    if (!response.ok || !data?.payload) {
      senseList.innerHTML = `<div class="sense-item muted">接口返回异常，请稍后重试。</div>`;
      collinsList.innerHTML = `<div class="sense-item muted">接口返回异常，请稍后重试。</div>`;
      return;
    }
    renderAll(data.payload, q);
  } catch (error) {
    const message = stripHtml(error?.message || "请求失败");
    senseList.innerHTML = `<div class="sense-item muted">${message}</div>`;
    collinsList.innerHTML = `<div class="sense-item muted">${message}</div>`;
  } finally {
    searchBtn.disabled = false;
  }
}

async function fetchSuggest(word) {
  const q = String(word || "").trim();
  if (!q) {
    renderSuggest([]);
    return;
  }

  const myToken = ++suggestToken;
  try {
    const response = await fetch(`/api/suggest?q=${encodeURIComponent(q)}&le=en`);
    const data = await response.json();
    if (myToken !== suggestToken) return;
    renderSuggest(data?.payload?.data?.entries || []);
  } catch {
    if (myToken !== suggestToken) return;
    renderSuggest([]);
  }
}

queryInput.addEventListener("input", () => {
  if (suggestTimer) clearTimeout(suggestTimer);
  suggestTimer = setTimeout(() => {
    fetchSuggest(queryInput.value);
  }, 200);
});

queryInput.addEventListener("mouseenter", () => {
  queryInput.focus({ preventScroll: true });
  queryInput.select();
});

queryInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    suggestList.classList.add("hidden");
    fetchDict(queryInput.value);
  }
});

searchBtn.addEventListener("click", () => {
  suggestList.classList.add("hidden");
  fetchDict(queryInput.value);
});

suggestList.addEventListener("click", (event) => {
  const button = event.target.closest(".suggest-item");
  if (!button) return;
  const nextWord = button.getAttribute("data-word");
  if (!nextWord) return;
  queryInput.value = nextWord;
  suggestList.classList.add("hidden");
  fetchDict(nextWord);
});

document.addEventListener("click", (event) => {
  if (!event.target.closest(".search-box")) {
    suggestList.classList.add("hidden");
  }
});

tabButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setActiveTab(button.dataset.tab || "simple");
    if (latestPayload) renderAll(latestPayload, queryInput.value);
  });
});

setActiveTab("simple");
fetchDict("hello");
