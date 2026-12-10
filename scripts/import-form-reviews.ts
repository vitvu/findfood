// Import review sinh viên từ CSV xuất từ Google Form.
// CSV cột: Tên quán, Số sao (1-5), Nhận xét, Giá đã trả (VND), Tên (tuỳ chọn)
// Chạy: npm run import:form -- path/to/form.csv
import { readFileSync } from "node:fs";
import { supabaseAdmin } from "../lib/supabase/server";
import { validateReview } from "../lib/validation";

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
  const [, ...rows] = parseCsv(readFileSync(file, "utf8"));
  const db = supabaseAdmin();
  const { data: rests, error } = await db.from("restaurants").select("id,name");
  if (error) throw error;
  const byName = new Map(rests!.map((r) => [r.name.trim().toLowerCase(), r.id]));

  let ok = 0, skipped = 0;
  for (const [name, stars, comment, price, author] of rows) {
    const id = byName.get(name?.trim().toLowerCase());
    const v = id
      ? validateReview({
          restaurant_id: id,
          rating: Number(stars),
          comment,
          price_paid: price?.trim() ? Number(price.replace(/\D/g, "")) : null,
          author_name: author,
        })
      : ({ ok: false, error: "không khớp tên quán" } as const);
    if (!v.ok) { console.warn(`Bỏ qua "${name}": ${v.error}`); skipped++; continue; }
    const { error: e } = await db.from("reviews").insert({ ...v.value, source: "student" });
    if (e) { console.warn(e.message); skipped++; } else ok++;
  }
  console.log(`Đã import ${ok}, bỏ qua ${skipped}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
