// Código del Apps Script de la Google Sheet (Extensiones → Apps Script).
// Columnas de la hoja "registro": B fecha … P timestamp, Q gym.
const SHEET_NAME = "registro";
const ENERGIA_MAP = ["sin fuerza", "normal", "con fuerza", "bestia"];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const data = JSON.parse(e.postData.contents);
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    const energiaLabel = data.energ >= 0 ? ENERGIA_MAP[data.energ] : "";
    const rows = data.series.map((serie, i) => [
      "",
      data.fecha,                             // B
      data.semana,                            // C
      data.tipo,                              // D
      data.sesion,                            // E
      i === 0 ? energiaLabel : "",            // F
      data.ejercicio,                         // G
      data.musculo,                           // H
      i + 1,                                  // I
      serie.r || "",                          // J
      serie.p || "",                          // K
      serie.t || "",                          // L
      i === 0 ? data.cal : "",                // M
      i === 0 ? data.comentario : "",         // N
      i === 0 ? (data.ciclo || "") : "",      // O
      i === 0 ? (data.ts || "") : "",         // P
      data.gym || "",                         // Q
    ]);
    if (rows.length) {
      sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: err.toString() });
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    const rows = sheet.getDataRange().getValues();
    const tz = Session.getScriptTimeZone();
    const byKey = {};

    rows.forEach(row => {
      const fechaRaw  = row[1];
      const ejercicio = row[6] || "";
      if (!fechaRaw || !ejercicio || ejercicio === "ejercicio") return;

      const fecha  = fechaRaw instanceof Date
        ? Utilities.formatDate(fechaRaw, tz, "yyyy-MM-dd")
        : String(fechaRaw);
      const sesion = row[4] || 1;
      const key = `${fecha}__${ejercicio}__${sesion}`;

      if (!byKey[key]) {
        byKey[key] = {
          fecha,
          semana:     row[2] || 0,
          tipo:       row[3] || "",
          sesion,
          energ:      ENERGIA_MAP.indexOf(row[5]),
          ejercicio,
          musculo:    row[7]  || "",
          cal:        row[12] || "",
          comentario: row[13] || "",
          ciclo:      row[14] || "",
          ts:         row[15] || "",
          gym:        row[16] || "",
          series:     []
        };
      }
      const rec = byKey[key];
      if (!rec.ts && row[15]) rec.ts = row[15];
      if (!rec.gym && row[16]) rec.gym = row[16];
      if (row[5] && rec.energ < 0) rec.energ = ENERGIA_MAP.indexOf(row[5]);
      rec.series.push({ r: String(row[9] || ""), p: String(row[10] || ""), t: String(row[11] || "") });
    });

    return json_({ ok: true, data: Object.values(byKey) });
  } catch (err) {
    return json_({ ok: false, error: err.toString() });
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
