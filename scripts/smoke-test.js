const { spawn } = require("child_process");

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function run() {
  const server = spawn(process.execPath, ["server/index.js"], { stdio: "ignore" });

  try {
    await sleep(1200);

    const home = await fetch("http://127.0.0.1:3000/");
    const html = await home.text();
    const logo = await fetch("http://127.0.0.1:3000/assets/youdao-logo.png");
    const suggestResponse = await fetch("http://127.0.0.1:3000/api/suggest?q=hello");
    const suggest = await suggestResponse.json();
    const dictResponse = await fetch("http://127.0.0.1:3000/api/dict?q=hello");
    const dict = await dictResponse.json();

    const result = {
      home_status: home.status,
      has_input_hello: html.includes('value="hello"'),
      has_main_js: html.includes("/main.js"),
      logo_status: logo.status,
      suggest_status: suggestResponse.status,
      suggest_entries: suggest?.payload?.data?.entries?.length || 0,
      dict_status: dictResponse.status,
      dict_query: dict.query,
      has_payload: Boolean(dict.payload),
      has_raw: Boolean(dict.raw),
      error: dict.error || null,
    };

    console.log(JSON.stringify(result, null, 2));

    if (result.home_status !== 200 || result.logo_status !== 200 || !result.has_payload) {
      process.exitCode = 1;
    }
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    server.kill();
  }
}

run();
