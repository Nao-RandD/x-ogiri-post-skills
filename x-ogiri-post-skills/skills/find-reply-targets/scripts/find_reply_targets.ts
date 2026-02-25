/**
 * Find reply targets (questions, ogiri, etc.) from verified accounts in the last 2 days,
 * generate reply suggestions using Grok, and export to CSV.
 *
 * Usage:
 *   npx tsx x-ogiri-post-skills/skills/find-reply-targets/scripts/find_reply_targets.ts
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const DEFAULT_BASE_URL = "https://api.x.ai";
const DEFAULT_MODEL = "grok-4-1-fast-reasoning";

function repoRoot(): string {
  const __filename = fileURLToPath(import.meta.url);
  return path.resolve(path.dirname(__filename), "..", "..", "..");
}

function loadDotenv(dotenvPath: string): Record<string, string> {
  if (!fs.existsSync(dotenvPath)) return {};
  const out: Record<string, string> = {};
  const lines = fs.readFileSync(dotenvPath, "utf8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const k = line.slice(0, eq).trim();
    let v = line.slice(eq + 1).trim();
    if (!k) continue;
    if (
      (v.startsWith('"') && v.endsWith('"')) ||
      (v.startsWith("'") && v.endsWith("'"))
    ) {
      v = v.slice(1, -1);
    }
    out[k] = v;
  }
  return out;
}

function timestampSlug(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${y}${m}${day}_${hh}${mm}${ss}`;
}

function dateTwoDaysAgo(d: Date): string {
  const ago = new Date(d);
  ago.setDate(ago.getDate() - 2);
  const y = ago.getFullYear();
  const m = String(ago.getMonth() + 1).padStart(2, "0");
  const day = String(ago.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseArgs(argv: string[]) {
  const args = {
    query: "大喜利 OR 質問募集 OR お題 OR 教えて OR 選手権",
    days: 2,
    out_dir: "data/replies",
    xai_api_key: "",
    xai_base_url: "",
    xai_model: "",
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => (i + 1 < argv.length ? argv[++i] : "");
    if (a === "--query") args.query = next();
    else if (a === "--days") args.days = Number(next());
    else if (a === "--out-dir") args.out_dir = next() || args.out_dir;
    else if (a === "--xai_api_key") args.xai_api_key = next();
    else if (a === "--xai_base_url") args.xai_base_url = next();
    else if (a === "--xai_model") args.xai_model = next();
  }
  return args;
}

async function postJson(url: string, headers: Record<string, string>, payload: any): Promise<any> {
  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${text}`);
  return JSON.parse(text);
}

function escapeCsv(val: string): string {
  if (typeof val !== "string") return "";
  // RFC 4180 compliance: Escape double quotes and wrap in quotes if needed
  if (val.includes(",") || val.includes("\n") || val.includes('"')) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  
  const possibleDotenvPaths = [
    path.join(repoRoot(), ".env"),
    path.join(repoRoot(), "..", "x-research-skills", ".env"),
    path.join(process.cwd(), ".env")
  ];
  
  let envConfig: Record<string, string> = {};
  for (const p of possibleDotenvPaths) {
    const config = loadDotenv(p);
    envConfig = { ...envConfig, ...config };
  }

  const xai_api_key = args.xai_api_key || process.env.XAI_API_KEY || envConfig.XAI_API_KEY;
  const xai_base_url = (args.xai_base_url || process.env.XAI_BASE_URL || envConfig.XAI_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");
  const xai_model = args.xai_model || process.env.XAI_MODEL || envConfig.XAI_MODEL || DEFAULT_MODEL;

  if (!xai_api_key) {
    console.error("Error: XAI_API_KEY is required.");
    process.exit(1);
  }

  const now = new Date();
  const since = dateTwoDaysAgo(now);
  const fullQuery = `(${args.query}) filter:blue_verified lang:ja -filter:replies since:${since}`;

  console.error(`Searching X for: ${fullQuery}`);

  const prompt = `以下の条件でX（旧Twitter）の投稿を検索し、リプライ候補を厳選してJSON形式で返してください。

1. x_search を使って、クエリ "${fullQuery}" で投稿を検索する。
2. 取得した投稿から、人間味が感じられ、リプライしやすいものを最大10件選ぶ。
3. 選んだ各投稿に対し、投稿者が喜ぶ、あるいは面白い「リプライ案（回答例）」を考える。
4. 結果を以下のJSON配列形式のみで返してください。余計な説明やマークダウンタグ（\`\`\`jsonなど）は含めないでください。
   [
     {
       "url": "投稿のURL",
       "datetime": "投稿日時",
       "content": "投稿内容",
       "reply_suggestion": "回答例"
     }
   ]
`;

  const payload = {
    model: xai_model,
    input: prompt,
    tools: [{ type: "x_search" }],
  };

  const url = `${xai_base_url}/v1/responses`;
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${xai_api_key}`,
  };

  const resp = await postJson(url, headers, payload);
  let text = "";
  if (Array.isArray(resp.output)) {
    for (const out of resp.output) {
      if (Array.isArray(out.content)) {
        for (const c of out.content) {
          if (c.text) text += c.text;
        }
      }
    }
  }

  if (!text) {
    console.error("Error: No text response received from API.");
    process.exit(1);
  }
  
  const jsonMatch = text.match(/\[\s*(\{.*\})?\s*\]/s);
  if (!jsonMatch) {
    console.error("Error: Failed to find valid JSON in response text.");
    process.exit(1);
  }

  let targets;
  try {
    targets = JSON.parse(jsonMatch[0]);
  } catch (e) {
    console.error("Error: Failed to parse JSON.");
    process.exit(1);
  }

  if (!Array.isArray(targets) || targets.length === 0) {
    console.error("No suitable posts found.");
    process.exit(0);
  }

  const ts = timestampSlug(now);
  const outDir = path.join(repoRoot(), args.out_dir, ts);
  fs.mkdirSync(outDir, { recursive: true });

  // 指定されたフォーマット: 投稿日時, 投稿内容, Xの投稿リンク, 回答例
  const csvRows = ["投稿日時,投稿内容,Xの投稿リンク,回答例"];
  for (const t of targets) {
    const row = [
      escapeCsv(t.datetime),
      escapeCsv(t.content),
      escapeCsv(t.url),
      escapeCsv(t.reply_suggestion)
    ].join(",");
    csvRows.push(row);
  }

  const csvFile = path.join(outDir, "targets.csv");
  fs.writeFileSync(csvFile, csvRows.join("\n"), "utf8");

  console.error(`Success: CSV saved to ${csvFile}`);
  console.log(csvRows.join("\n"));
}

main().catch(err => {
  console.error("Fatal error:", err);
  process.exit(1);
});
