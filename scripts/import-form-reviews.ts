// Import review sinh viên từ CSV Google Sheets (câu trả lời của Form tạo bởi form:make).
// Sheets → Tệp → Tải xuống → CSV.  Chạy: npm run import:form -- path/to/form.csv
// Đọc cột theo tiêu đề câu hỏi (lib/form.ts → Q). Quán tra theo google-form/form-choices.json.
import { readFileSync } from "node:fs";
import { supabaseAdmin } from "../lib/supabase/server";
import { parseFormRow } from "../lib/form";

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); cell = ""; rows.push(row); row = [];
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error("Dùng: npm run import:form -- file.csv");
  const [header, ...rows] = parseCsv(readFileSync(file, "utf8").replace(/^﻿/, ""));
  const choices = JSON.parse(readFileSync("google-form/form-choices.json", "utf8")) as Record<string, string>;

  const db = supabaseAdmin();
  const { data: tags, error } = await db.from("tags").select("id,slug,label");
  if (error) throw error;
  const tagByLabel = Object.fromEntries(tags!.map((t) => [t.label, t.slug]));
  const tagId = Object.fromEntries(tags!.map((t) => [t.slug, t.id]));

  let ok = 0, skipped = 0, tagged = 0;
  for (const [i, row] of rows.entries()) {
    const r = parseFormRow(header, row, choices, tagByLabel);
    if (!r.ok) { console.warn(`Dòng ${i + 2}: bỏ qua — ${r.error}`); skipped++; continue; }
    const { error: e } = await db.from("reviews").insert({ ...r.review, source: "student" });
    if (e) { console.warn(`Dòng ${i + 2}: ${e.message}`); skipped++; continue; }
    ok++;
    if (r.tags.length) {
      const { error: e2 } = await db.from("restaurant_tags").upsert(
        r.tags.map((s) => ({ restaurant_id: r.review.restaurant_id, tag_id: tagId[s] })),
        { onConflict: "restaurant_id,tag_id" },
      );
      if (!e2) tagged += r.tags.length;
    }
  }
  console.log(`Đã import ${ok} review, gắn ${tagged} tag, bỏ qua ${skipped}`);
  console.log("Lưu ý: chạy lại cùng file sẽ nhân đôi review — chỉ import phần câu trả lời mới.");
}

main().catch((e) => { console.error(e); process.exit(1); });
