// Manual Netlify deploy: static files from ./out plus the prebuilt function zip.
// Usage: NETLIFY_ACCESS_TOKEN=... node scripts/deploy.mjs [functionZip]
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const SITE_ID = "54e57df3-0d25-4a83-ba7a-1ce242321ea7";
const TOKEN = process.env.NETLIFY_ACCESS_TOKEN;
const API = "https://api.netlify.com/api/v1";
const OUT = "out";
const FN_ZIP = process.argv[2] || "";
const FN_NAME = "api";

if (!TOKEN) {
  console.error("NETLIFY_ACCESS_TOKEN is missing");
  process.exit(1);
}

function walk(dir) {
  const files = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) files.push(...walk(p));
    else files.push(p);
  }
  return files;
}

const sha1 = (buf) => createHash("sha1").update(buf).digest("hex");
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

const local = walk(OUT);
const files = {};
const shaToPath = {};
for (const p of local) {
  const rel = "/" + relative(OUT, p).split(sep).join("/");
  const hash = sha1(readFileSync(p));
  files[rel] = hash;
  shaToPath[hash] = p;
}

let functions = {};
let fnZip = null;
if (FN_ZIP) {
  fnZip = readFileSync(FN_ZIP);
  functions = { [FN_NAME]: sha256(fnZip) };
}

const res = await fetch(`${API}/sites/${SITE_ID}/deploys`, {
  method: "POST",
  headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
  body: JSON.stringify({ files, functions, draft: false }),
});
const deploy = await res.json();
if (!res.ok) {
  console.error("Create deploy failed", res.status, JSON.stringify(deploy).slice(0, 600));
  process.exit(1);
}
console.log("deploy", deploy.id, "state", deploy.state);

for (const hash of deploy.required || []) {
  const p = shaToPath[hash];
  if (!p) {
    console.error("Unknown required hash", hash);
    continue;
  }
  const rel = relative(OUT, p).split(sep).join("/");
  const up = await fetch(`${API}/deploys/${deploy.id}/files/${rel}`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/octet-stream" },
    body: readFileSync(p),
  });
  if (!up.ok) console.error("Upload failed", rel, up.status, (await up.text()).slice(0, 200));
}

if (fnZip && (deploy.required_functions || []).length) {
  const up = await fetch(`${API}/deploys/${deploy.id}/functions/${FN_NAME}?runtime=js`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/octet-stream" },
    body: fnZip,
  });
  if (!up.ok) console.error("Function upload failed", up.status, (await up.text()).slice(0, 400));
  else console.log("function uploaded");
}

for (let i = 0; i < 40; i += 1) {
  await new Promise((r) => setTimeout(r, 3000));
  const r = await fetch(`${API}/deploys/${deploy.id}`, { headers: { Authorization: `Bearer ${TOKEN}` } });
  const d = await r.json();
  console.log("state", d.state, d.error_message || "");
  if (d.state === "ready" || d.state === "error") {
    console.log(JSON.stringify({ id: d.id, state: d.state, url: d.ssl_url, functions: d.available_functions }));
    process.exit(d.state === "ready" ? 0 : 1);
  }
}
process.exit(0);
