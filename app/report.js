// Construct a print document from plain DOM text. Report cells may contain user-entered data.
export function printRows(title, rows) {
  const win = window.open("", "_blank");
  if (!win) throw Error("برای چاپ، بازشدن پنجره گزارش را مجاز کنید.");
  win.opener = null;
  const doc = win.document;
  doc.documentElement.lang = "fa";
  doc.documentElement.dir = "rtl";
  doc.title = title;
  const style = doc.createElement("style");
  style.textContent =
    "@font-face{font-family:Naz;src:url('" +
    location.origin +
    "/assets/BNazanin.woff2')}body{font:14px Naz,Tahoma;padding:12px;color:#183958}table{border-collapse:collapse;width:100%}th,td{border:1px solid #bccbd8;padding:4px;text-align:right;overflow-wrap:anywhere;max-width:280px;vertical-align:top}th{background:#e8f0f6}thead{display:table-header-group}tr{break-inside:avoid}@page{size:A4 landscape;margin:9mm}";
  doc.head.append(style);
  const head = doc.createElement("h1");
  head.textContent = title;
  doc.body.append(head);
  const note = doc.createElement("p");
  note.textContent =
    "خودروسازان بم · " +
    rows.length.toLocaleString("fa-IR") +
    " رکورد · " +
    new Date().toLocaleDateString("fa-IR");
  doc.body.append(note);
  const grid = doc.createElement("table");
  doc.body.append(grid);
  const headers = grid.createTHead().insertRow(),
    columns = Object.keys(rows[0] || {});
  for (const c of columns) {
    const cell = doc.createElement("th");
    cell.textContent = c;
    headers.append(cell);
  }
  const body = grid.createTBody();
  for (const row of rows) {
    const tr = body.insertRow();
    for (const c of columns) tr.insertCell().textContent = row[c] ?? "";
  }
  void doc.fonts.ready.then(() => {
    win.focus();
    win.print();
  });
}
