/**
 * Rounded — Google Apps Script Sync Client (Phase 2 Ready)
 * Uses text/plain POST payload to avoid Apps Script CORS preflight rejections.
 */
window.RoundedApi = (function () {
  async function request(scriptUrl, action, payload = {}, idToken = "") {
    if (!scriptUrl) {
      return { ok: false, offline: true, message: "No Apps Script endpoint configured yet." };
    }
    const res = await fetch(scriptUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action, idToken, payload })
    });
    if (!res.ok) {
      throw new Error(`Sync HTTP ${res.status}`);
    }
    return res.json();
  }

  async function syncProfile(scriptUrl, state, idToken) {
    return request(scriptUrl, "syncProfile", {
      profile: state.profile,
      benchmarks: state.benchmarks,
      trials: state.trials
    }, idToken);
  }

  async function fetchLeaderboard(scriptUrl) {
    if (!scriptUrl) return null;
    const res = await fetch(`${scriptUrl}?action=leaderboard`);
    if (!res.ok) return null;
    return res.json();
  }

  return { syncProfile, fetchLeaderboard };
})();
