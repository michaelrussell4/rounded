/**
 * Rounded — Google Apps Script Backend Skeleton (script.google.com)
 *
 * Attach this script to a Google Sheet, run `setupSheets()` once, then deploy as:
 *   Web App -> Execute as: Me -> Who has access: Anyone
 *
 * Frontend posts JSON as `Content-Type: text/plain;charset=utf-8` to avoid
 * Apps Script CORS preflight rejections.
 */

const SHEETS = {
  USERS: "Users",
  PROGRESS: "Progress",
  WORKSHOP: "Workshop",
  TRIALS: "Trials"
};

/**
 * Run once from the Apps Script editor to initialize the Sheet tabs & headers.
 */
function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const schemas = {
    [SHEETS.USERS]: ["userId", "displayName", "motto", "roundedScore", "activePillars", "updatedAt"],
    [SHEETS.PROGRESS]: ["userId", "benchmarkId", "done", "date", "note", "proofUrl", "updatedAt"],
    [SHEETS.WORKSHOP]: ["workshopId", "pillarId", "name", "tagline", "author", "milestonesJson", "votes", "status", "createdAt"],
    [SHEETS.TRIALS]: ["userId", "trialId", "passed", "score", "total", "date"]
  };

  Object.keys(schemas).forEach((name) => {
    let sheet = ss.getSheetByName(name);
    if (!sheet) sheet = ss.insertSheet(name);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(schemas[name]);
    }
  });
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Verifies a Google Identity Services (GIS) ID token (JWT) without storing passwords.
 * Returns { sub, email, name } on success, or null on failure.
 */
function verifyGoogleToken(idToken) {
  if (!idToken) return null;
  try {
    const res = UrlFetchApp.fetch(
      "https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(idToken),
      { muteHttpExceptions: true }
    );
    if (res.getResponseCode() !== 200) return null;
    const data = JSON.parse(res.getContentText());
    return data && data.sub ? { sub: data.sub, email: data.email, name: data.name } : null;
  } catch (err) {
    return null;
  }
}

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || "ping";
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  if (action === "ping") {
    return jsonOut({ ok: true, service: "Rounded Apps Script API", timestamp: new Date().toISOString() });
  }

  if (action === "leaderboard") {
    const sheet = ss.getSheetByName(SHEETS.USERS);
    if (!sheet || sheet.getLastRow() <= 1) return jsonOut({ ok: true, rows: [] });
    const values = sheet.getDataRange().getValues();
    const headers = values.shift();
    const rows = values
      .map((r) => Object.fromEntries(headers.map((h, i) => [h, r[i]])))
      .sort((a, b) => Number(b.roundedScore || 0) - Number(a.roundedScore || 0))
      .slice(0, 100);
    return jsonOut({ ok: true, rows });
  }

  if (action === "workshop") {
    const sheet = ss.getSheetByName(SHEETS.WORKSHOP);
    if (!sheet || sheet.getLastRow() <= 1) return jsonOut({ ok: true, items: [] });
    const values = sheet.getDataRange().getValues();
    const headers = values.shift();
    const items = values.map((r) => Object.fromEntries(headers.map((h, i) => [h, r[i]])));
    return jsonOut({ ok: true, items });
  }

  return jsonOut({ ok: false, error: "Unknown GET action" });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const body = JSON.parse(e.postData.contents || "{}");
    const { action, idToken, payload } = body;

    // Require verified Google Sign-In for all writes
    const user = verifyGoogleToken(idToken);
    if (!user) {
      return jsonOut({ ok: false, error: "Unauthorized: valid Google ID token required." });
    }

    if (action === "syncProfile") {
      // TODO (Phase 2): Upsert user row in Users, Progress, and Trials tabs
      return jsonOut({ ok: true, userId: user.sub, syncedAt: new Date().toISOString() });
    }

    return jsonOut({ ok: false, error: "Unknown POST action" });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
