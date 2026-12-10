// Tự sinh bởi scripts/make-google-form.ts — đừng sửa tay.
// Cách dùng: script.google.com → Dự án mới → dán toàn bộ file → Lưu → chọn hàm createForm → Chạy → cấp quyền.
// Xem link Form + Sheet trong "Nhật ký thực thi" (Execution log).
function createForm() {
  const form = FormApp.create("Review quán ăn quanh Greenwich Hà Nội");
  form.setDescription(
    "Giúp sinh viên Greenwich chọn quán: chấm điểm và cho biết giá bạn thực sự trả. " +
    "Mất 1 phút. Review sẽ hiện trong app \"Hôm nay ăn gì?\"."
  );
  form.setCollectEmail(false);
  form.setAllowResponseEdits(false);

  form.addListItem()
    .setTitle("Quán bạn đã ăn")
    .setHelpText("Quán xếp theo khoảng cách tới trường. Quán trùng tên có kèm địa chỉ.")
    .setChoiceValues(["Second Home","Cà Phê Moon","Le Monde Steak","Nhà hàng Habit BBQ","Cá Thùy Linh","Ba Ba Sơn Đông","Bún Chả Sinh Từ","Aventus Coffee Trần Thái Tông","Cơm thợ xây","Cơm văn phòng","Cà Phê Red Dawn","Laika Café","The Orange Project","Cafe Mậu Dịch","Nhà hàng Gà Cựa","Maison Sen Buffet","Cà Phê Fimo Sp","Cơm Tấm Tường Hân","Quán bún chả","Nét Huế","Mr. Dakgalbi","Texas Chicken","bami king","Highlands Coffee — cách 397m","Cà Phê Hải Yến","Nhậu tự do","Cà Phê Huyền","The Coffee House — 36 Duy Tân","Ding Tea","Kuma Pizza","Cà Phê Aha","Twitterbeans Coffee","Pho Vinh Thinh","Hanoi Corner Cafe","The Pizza Company","Fresh Garden","Som ตำ Thai","Win Cafe","Xôi Cô Oanh","McDonald's","Dynamic Cafe","Pizza 4P's","Nhà Hàng Kombo","Thái Phở Cuốn","Takoyaki","Highlands Coffee — cách 618m","Phở","V cafe","bánh mì","The Cafein","Bánh mì A Phúc","Tam Hoa Trá","Starbucks","Zamia Coffe","Phê La (Thành Thái)","Highlands Coffee — cách 659m","Quán Ăn Huế Nam Giao","Royaltea","Mini Food Court","Quán cóc liêu xiêu một câu thơ - B+ cafe","The Coffee House — 302 Cầu Giấy","Summer Tea & Cafe","Rubic 8","Nhà Hàng Bò Đội Nón","Quầy ăn nhanh Bảo Sơn","F City","Sinh Cafe","Trường Sa Quán","Đào Garden Coffee","Bún Ngan Chùa Hà","Cơm Nam Đen","Quán Bún Miến Ngan Số 10","Lotteria","Korea Food","Xu-Xẻng","Nhà hàng Hà Đăng","Bún đậu Tú Kiểu","Quán 286","Olo Tea&Coffee","Bánh cuốn Bà Khê","Canteen A10","Cafe Cây Khế","Highlands Coffee — 107 Đường Nguyễn Phong Sắc","TocoToco","Popeyes","AHA CaFe — N09B1 Phố Thành Thái","AHA Cafe — cách 891m","Samcheop Topokki","Timeline Coffee","Bánh mì Du mục","Cafe Góc Phố","G46","The Coffee House — 2 Hồ Tùng Mậu","Cơm sinh viên","Cà Phê Ban Mê","Quán cơm Đại Long","Trà Sữa BoBaBop","K+ Garden Coffee","Ydo!","Joy Lab - Work n Cafe","Mixue","Trâu Kinh Bắc Thành Thái","Kiốt món bình dân","Minh Anh Cafe","Cà Phê Vui Vẻ"])
    .setRequired(true);

  form.addScaleItem()
    .setTitle("Chấm điểm (1-5 sao)")
    .setBounds(1, 5)
    .setLabels("Tệ", "Rất ngon")
    .setRequired(true);

  form.addTextItem()
    .setTitle("Giá 1 suất bạn đã trả (VND)")
    .setHelpText("Ví dụ: 30000. Để trống nếu không nhớ.")
    .setValidation(FormApp.createTextValidation()
      .requireNumberBetween(0, 2000000)
      .setHelpText("Nhập số tiền, ví dụ 30000")
      .build());

  form.addParagraphTextItem().setTitle("Nhận xét");

  form.addCheckboxItem()
    .setTitle("Quán có gì? (chọn nếu đúng)")
    .setChoiceValues(["Có ổ cắm","Có wifi","Ngồi học được","Ăn nhanh <15 phút","Ship tới trường"]);

  form.addTextItem().setTitle("Tên bạn (không bắt buộc)");

  const ss = SpreadsheetApp.create("Review quán ăn Greenwich (câu trả lời)");
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());

  Logger.log("Link gửi sinh viên: " + form.getPublishedUrl());
  Logger.log("Link sửa Form: " + form.getEditUrl());
  Logger.log("Sheet câu trả lời: " + ss.getUrl());
}
