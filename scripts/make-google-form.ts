// Sinh Google Apps Script tạo Form review + file ánh xạ nhãn dropdown → restaurant_id.
// Chạy: npm run form:make  → dán google-form/create-form.gs vào script.google.com rồi Run.
import { mkdirSync, writeFileSync } from "node:fs";
import { fetchRestaurants } from "../lib/queries";
import { filterRestaurants } from "../lib/restaurants";
import { buildFormChoices, Q } from "../lib/form";
import { supabaseAnon } from "../lib/supabase/server";

async function main() {
  const list = filterRestaurants(await fetchRestaurants(), {}); // sắp theo khoảng cách
  const choices = buildFormChoices(list);
  const { data: tags, error } = await supabaseAnon().from("tags").select("slug,label").order("id");
  if (error) throw error;

  mkdirSync("google-form", { recursive: true });
  writeFileSync(
    "google-form/form-choices.json",
    JSON.stringify(Object.fromEntries(choices.map((c) => [c.label, c.id])), null, 2) + "\n",
  );

  const gs = `// Tự sinh bởi scripts/make-google-form.ts — đừng sửa tay.
// Cách dùng: script.google.com → Dự án mới → dán toàn bộ file → Lưu → chọn hàm createForm → Chạy → cấp quyền.
// Xem link Form + Sheet trong "Nhật ký thực thi" (Execution log).
function createForm() {
  const form = FormApp.create("Review quán ăn quanh Greenwich Hà Nội");
  form.setDescription(
    "Giúp sinh viên Greenwich chọn quán: chấm điểm và cho biết giá bạn thực sự trả. " +
    "Mất 1 phút. Review sẽ hiện trong app \\"Hôm nay ăn gì?\\"."
  );
  form.setCollectEmail(false);
  form.setAllowResponseEdits(false);

  form.addListItem()
    .setTitle(${JSON.stringify(Q.restaurant)})
    .setHelpText("Quán xếp theo khoảng cách tới trường. Quán trùng tên có kèm địa chỉ.")
    .setChoiceValues(${JSON.stringify(choices.map((c) => c.label))})
    .setRequired(true);

  form.addScaleItem()
    .setTitle(${JSON.stringify(Q.rating)})
    .setBounds(1, 5)
    .setLabels("Tệ", "Rất ngon")
    .setRequired(true);

  form.addTextItem()
    .setTitle(${JSON.stringify(Q.price)})
    .setHelpText("Ví dụ: 30000. Để trống nếu không nhớ.")
    .setValidation(FormApp.createTextValidation()
      .requireNumberBetween(0, 2000000)
      .setHelpText("Nhập số tiền, ví dụ 30000")
      .build());

  form.addParagraphTextItem().setTitle(${JSON.stringify(Q.comment)});

  form.addCheckboxItem()
    .setTitle(${JSON.stringify(Q.tags)})
    .setChoiceValues(${JSON.stringify(tags!.map((t) => t.label))});

  form.addTextItem().setTitle(${JSON.stringify(Q.name)});

  const ss = SpreadsheetApp.create("Review quán ăn Greenwich (câu trả lời)");
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());

  Logger.log("Link gửi sinh viên: " + form.getPublishedUrl());
  Logger.log("Link sửa Form: " + form.getEditUrl());
  Logger.log("Sheet câu trả lời: " + ss.getUrl());
}
`;
  writeFileSync("google-form/create-form.gs", gs);
  console.log(`Đã sinh google-form/create-form.gs (${choices.length} quán, ${tags!.length} tag)`);
}

main().catch((e) => { console.error(e); process.exit(1); });
