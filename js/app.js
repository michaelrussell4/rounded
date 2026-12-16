/**
 * Rounded — Main Application Controller
 * Local-first SPA with Compass/Profile, The Canon, Community Workshop,
 * Knowledge Trials, and Breadth-Weighted Leaderboards.
 */
(function () {
  const SAMPLE_LEADERBOARD = [
    { name: "Arthur V.", pillars: 7, feats: 38, trials: 3, score: 728, topPillar: "Craft & Trades" },
    { name: "Miriam S.", pillars: 6, feats: 34, trials: 2, score: 585, topPillar: "Arts & Music" },
    { name: "Thomas H.", pillars: 6, feats: 29, trials: 2, score: 510, topPillar: "Body & Sport" },
    { name: "Clara M.", pillars: 5, feats: 25, trials: 1, score: 385, topPillar: "Letters & Lore" },
    { name: "Jonah R.", pillars: 4, feats: 19, trials: 1, score: 280, topPillar: "Field & Nature" }
  ];

  let pillars = [];
  let canon = [];
  let trials = [];
  let state = RoundedState.load();

  let currentView = "compass";
  let selectedPillarFilter = "all";
  let openDisciplineId = null;
  let activeTrialId = null;
  let trialAnswers = {};
  let trialSubmitted = false;

  const $ = (sel) => document.querySelector(sel);

  function escapeHtml(str = "") {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function pillarById(id) {
    return pillars.find((p) => p.id === id) || { name: id, shortName: id };
  }

  function persist() {
    RoundedState.save(state);
  }

  async function init() {
    const [pRes, cRes, tRes] = await Promise.all([
      fetch("data/pillars.json"),
      fetch("data/canon.json"),
      fetch("data/trials.json")
    ]);
    pillars = await pRes.json();
    canon = await cRes.json();
    trials = await tRes.json();

    bindHeaderEvents();
    render();
  }

  function bindHeaderEvents() {
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentView = btn.dataset.view;
        openDisciplineId = null;
        activeTrialId = null;
        render();
      });
    });

    $("#brandHome").addEventListener("click", () => {
      currentView = "compass";
      render();
    });

    $("#syncSettingsBtn").addEventListener("click", openSettingsModal);
  }

  function updateNavHighlight() {
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === currentView);
    });
  }

  function render() {
    updateNavHighlight();
    const root = $("#appRoot");
    if (currentView === "compass") renderCompassView(root);
    else if (currentView === "canon") renderCanonView(root);
    else if (currentView === "workshop") renderWorkshopView(root);
    else if (currentView === "trials") renderTrialsView(root);
    else if (currentView === "leaderboards") renderLeaderboardsView(root);
  }

  /* ===================== 1. COMPASS / PROFILE ===================== */
  function renderCompassView(root) {
    const metrics = RoundedScoring.computeProfileMetrics(pillars, canon, state);
    const adoptedWorkshop = state.workshop.filter((w) => w.adopted);

    root.innerHTML = `
      <section class="dashboard-hero">
        <div class="card card-ruled">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.75rem;flex-wrap:wrap;">
            <div>
              <span class="pill pill-verified">Personal Ledger</span>
              <h1 class="section-title" style="margin-top:0.4rem;">${escapeHtml(state.profile.name)}</h1>
              <p class="section-subtitle">${escapeHtml(state.profile.motto)}</p>
            </div>
            <button class="btn btn-sm" id="editProfileBtn">Edit Profile</button>
          </div>

          <div class="stat-strip">
            <div class="stat-box">
              <div class="stat-label">Rounded Score</div>
              <div class="stat-value">${metrics.roundedScore}</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">Active Pillars</div>
              <div class="stat-value">${metrics.activePillars} / 7</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">Breadth Bonus</div>
              <div class="stat-value">${metrics.breadthMultiplier.toFixed(1)}x</div>
            </div>
          </div>

          <div style="margin-top:1.25rem;">
            <h3 style="font-size:1.15rem;">Guild Seals</h3>
            <div class="seal-grid">
              ${metrics.seals
                .map(
                  (s) => `
                <div class="seal ${s.unlocked ? "" : "locked"}" title="${escapeHtml(s.desc)}">
                  <span>${s.unlocked ? "✦" : "○"}</span>
                  <span>${escapeHtml(s.name)}</span>
                </div>`
                )
                .join("")}
            </div>
          </div>

          <div style="margin-top:1.25rem;display:flex;gap:0.5rem;flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" id="goCanonBtn">Explore The Canon</button>
            <button class="btn btn-sm" id="exportLedgerBtn">Export JSON</button>
            <label class="btn btn-sm" style="cursor:pointer;">
              Import JSON
              <input type="file" id="importLedgerInput" accept="application/json" style="display:none;" />
            </label>
          </div>
        </div>

        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div>
              <h2 style="font-size:1.35rem;">The Seven Arts Compass</h2>
              <p class="section-subtitle">Breadth &amp; depth across all seven classical pillars</p>
            </div>
            <span class="pill mono">${metrics.totalDone} feats</span>
          </div>
          <div class="compass-wrap">
            ${RoundedRadar.render(pillars, metrics.pillarScores)}
          </div>
        </div>
      </section>

      <section style="margin-bottom:1.5rem;">
        <div class="section-header">
          <div>
            <h2 class="section-title">Active Canon Disciplines</h2>
            <p class="section-subtitle">Click any discipline to check off benchmarks or add proof notes &amp; photos.</p>
          </div>
        </div>
        ${
          metrics.activeDisciplines.length === 0
            ? `<div class="card" style="text-align:center;padding:2rem;">
                <p style="color:var(--ink-secondary);margin-bottom:0.8rem;">Your ledger is fresh. Pick a discipline from <strong>The Canon</strong> and mark your first feat.</p>
                <button class="btn btn-primary" id="emptyGoCanonBtn">Browse The Canon</button>
              </div>`
            : `<div class="grid-3">
                ${metrics.activeDisciplines
                  .map(({ discipline, progress }) => renderDisciplineCardHtml(discipline, progress))
                  .join("")}
              </div>`
        }
      </section>

      ${
        adoptedWorkshop.length > 0
          ? `<section>
              <div class="section-header">
                <div>
                  <h2 class="section-title">Adopted Workshop Pursuits</h2>
                  <p class="section-subtitle">Personal &amp; community uncanonized tracks on your profile.</p>
                </div>
              </div>
              <div class="grid-3">
                ${adoptedWorkshop
                  .map(
                    (w) => `
                  <div class="card">
                    <span class="pill">${escapeHtml(pillarById(w.pillarId).shortName)} · Workshop</span>
                    <h3 style="font-size:1.2rem;margin-top:0.4rem;">${escapeHtml(w.name)}</h3>
                    <p class="section-subtitle" style="margin-bottom:0.7rem;">${escapeHtml(w.tagline)}</p>
                    <ul class="tier-list">
                      ${w.milestones
                        .map((m, idx) => {
                          const checked = !!state.workshopProgress[w.id]?.[idx];
                          return `<li class="benchmark-row" style="padding:0.35rem 0;">
                            <input type="checkbox" data-ws-id="${w.id}" data-ws-idx="${idx}" ${checked ? "checked" : ""} />
                            <span class="${checked ? "benchmark-done" : ""}">${escapeHtml(m)}</span>
                          </li>`;
                        })
                        .join("")}
                    </ul>
                  </div>`
                  )
                  .join("")}
              </div>
            </section>`
          : ""
      }
    `;

    $("#editProfileBtn")?.addEventListener("click", openProfileModal);
    $("#goCanonBtn")?.addEventListener("click", () => {
      currentView = "canon";
      render();
    });
    $("#emptyGoCanonBtn")?.addEventListener("click", () => {
      currentView = "canon";
      render();
    });
    $("#exportLedgerBtn")?.addEventListener("click", () => RoundedState.exportJson(state));
    $("#importLedgerInput")?.addEventListener("change", handleImportJson);

    root.querySelectorAll("[data-open-disc]").forEach((el) => {
      el.addEventListener("click", () => openDisciplineModal(el.dataset.openDisc));
    });

    root.querySelectorAll("[data-ws-id]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const { wsId, wsIdx } = cb.dataset;
        if (!state.workshopProgress[wsId]) state.workshopProgress[wsId] = {};
        state.workshopProgress[wsId][wsIdx] = cb.checked;
        persist();
        render();
      });
    });
  }

  /* ===================== 2. THE CANON ===================== */
  function renderDisciplineCardHtml(disc, progress) {
    const pillar = pillarById(disc.pillarId);
    const passedTrial = trials.some((t) => t.disciplineId === disc.id && state.trials[t.id]?.passed);
    return `
      <div class="card discipline-card" data-open-disc="${disc.id}">
        <div class="discipline-top">
          <div>
            <span class="pill">${escapeHtml(pillar.shortName)}</span>
            ${passedTrial ? `<span class="pill pill-verified">✓ Theory</span>` : ""}
          </div>
          <span class="pill pill-rank">${progress.rank}</span>
        </div>
        <h3 class="discipline-name">${escapeHtml(disc.name)}</h3>
        <p style="font-size:0.84rem;color:var(--ink-muted);flex:1;">${escapeHtml(disc.tagline)}</p>
        <div>
          <div style="display:flex;justify-content:space-between;font-size:0.76rem;color:var(--ink-secondary);margin-bottom:0.25rem;">
            <span class="mono">${progress.completed}/${progress.total} feats</span>
            <span class="mono">${progress.pct}%</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${progress.pct}%"></div>
          </div>
        </div>
      </div>
    `;
  }

  function renderCanonView(root) {
    const filtered =
      selectedPillarFilter === "all"
        ? canon
        : canon.filter((d) => d.pillarId === selectedPillarFilter);

    root.innerHTML = `
      <div class="section-header">
        <div>
          <h1 class="section-title">The Official Canon</h1>
          <p class="section-subtitle">Curated disciplines across the Seven Arts. Official feats count toward your Compass &amp; Ranked Leaderboards.</p>
        </div>
      </div>

      <div class="filter-bar">
        <button class="filter-chip ${selectedPillarFilter === "all" ? "active" : ""}" data-pillar="all">All Seven Arts (${canon.length})</button>
        ${pillars
          .map(
            (p) => `
          <button class="filter-chip ${selectedPillarFilter === p.id ? "active" : ""}" data-pillar="${p.id}">
            ${escapeHtml(p.name)}
          </button>`
          )
          .join("")}
      </div>

      <div class="grid-3">
        ${filtered
          .map((d) => renderDisciplineCardHtml(d, RoundedScoring.getDisciplineProgress(d, state.benchmarks)))
          .join("")}
      </div>
    `;

    root.querySelectorAll(".filter-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedPillarFilter = btn.dataset.pillar;
        render();
      });
    });

    root.querySelectorAll("[data-open-disc]").forEach((el) => {
      el.addEventListener("click", () => openDisciplineModal(el.dataset.openDisc));
    });
  }

  /* ===================== 3. COMMUNITY WORKSHOP ===================== */
  function renderWorkshopView(root) {
    const sorted = [...state.workshop].sort((a, b) => b.votes - a.votes);
    root.innerHTML = `
      <div class="section-header">
        <div>
          <h1 class="section-title">The Community Workshop</h1>
          <p class="section-subtitle">Propose uncanonized skills, adopt them onto your profile, and upvote favorites toward official Canonization (10+ votes).</p>
        </div>
        <button class="btn btn-primary" id="proposeSkillBtn">+ Propose a Discipline</button>
      </div>

      <div class="grid-2">
        ${sorted
          .map((w) => {
            const voted = state.votedWorkshopIds.includes(w.id);
            const ready = w.votes >= 10;
            return `
            <div class="card card-ruled">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
                <span class="pill">${escapeHtml(pillarById(w.pillarId).name)}</span>
                ${ready ? `<span class="pill pill-rank">★ Canon Candidate</span>` : `<span class="pill mono">${w.votes}/10 votes</span>`}
              </div>
              <h3 style="font-size:1.35rem;margin-top:0.5rem;">${escapeHtml(w.name)}</h3>
              <p style="font-size:0.86rem;color:var(--ink-secondary);margin:0.25rem 0 0.7rem;">${escapeHtml(w.tagline)}</p>
              <ul style="margin:0 0 0.9rem 1.1rem;padding:0;font-size:0.84rem;color:var(--ink-muted);">
                ${w.milestones.map((m) => `<li style="margin-bottom:0.2rem;">${escapeHtml(m)}</li>`).join("")}
              </ul>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">
                <span style="font-size:0.78rem;color:var(--ink-muted);">Proposed by ${escapeHtml(w.author)}</span>
                <div style="display:flex;gap:0.45rem;">
                  <button class="btn btn-sm ${voted ? "btn-brass" : ""}" data-vote-ws="${w.id}">
                    ${voted ? "▲ Upvoted" : "△ Upvote"} (${w.votes})
                  </button>
                  <button class="btn btn-sm ${w.adopted ? "btn-primary" : ""}" data-adopt-ws="${w.id}">
                    ${w.adopted ? "✓ On My Profile" : "+ Adopt"}
                  </button>
                </div>
              </div>
            </div>`;
          })
          .join("")}
      </div>
    `;

    $("#proposeSkillBtn").addEventListener("click", openProposeModal);

    root.querySelectorAll("[data-vote-ws]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.voteWs;
        const item = state.workshop.find((x) => x.id === id);
        if (!item) return;
        const idx = state.votedWorkshopIds.indexOf(id);
        if (idx >= 0) {
          state.votedWorkshopIds.splice(idx, 1);
          item.votes = Math.max(0, item.votes - 1);
        } else {
          state.votedWorkshopIds.push(id);
          item.votes += 1;
        }
        persist();
        render();
      });
    });

    root.querySelectorAll("[data-adopt-ws]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = state.workshop.find((x) => x.id === btn.dataset.adoptWs);
        if (!item) return;
        item.adopted = !item.adopted;
        persist();
        render();
      });
    });
  }

  /* ===================== 4. KNOWLEDGE TRIALS ===================== */
  function renderTrialsView(root) {
    if (activeTrialId) {
      const trial = trials.find((t) => t.id === activeTrialId);
      if (trial) return renderTrialRunner(root, trial);
    }

    root.innerHTML = `
      <div class="section-header">
        <div>
          <h1 class="section-title">Knowledge Trials</h1>
          <p class="section-subtitle">Optional guild examinations that verify theory, safety, and foundational understanding (+25 pts &amp; Verified Theory Crest).</p>
        </div>
      </div>

      <div class="grid-3">
        ${trials
          .map((t) => {
            const record = state.trials[t.id];
            return `
            <div class="card card-ruled" style="display:flex;flex-direction:column;gap:0.6rem;">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="pill">${escapeHtml(pillarById(t.pillarId).shortName)}</span>
                ${
                  record?.passed
                    ? `<span class="pill pill-verified">✓ Passed (${record.score}/${record.total})</span>`
                    : `<span class="pill mono">${t.questions.length} Qs</span>`
                }
              </div>
              <h3 style="font-size:1.25rem;">${escapeHtml(t.title)}</h3>
              <p style="font-size:0.85rem;color:var(--ink-muted);flex:1;">${escapeHtml(t.subtitle)}</p>
              <button class="btn ${record?.passed ? "" : "btn-primary"} btn-sm" data-start-trial="${t.id}">
                ${record?.passed ? "Retake Trial" : "Begin Examination"}
              </button>
            </div>`;
          })
          .join("")}
      </div>
    `;

    root.querySelectorAll("[data-start-trial]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTrialId = btn.dataset.startTrial;
        trialAnswers = {};
        trialSubmitted = false;
        render();
      });
    });
  }

  function renderTrialRunner(root, trial) {
    let score = 0;
    if (trialSubmitted) {
      trial.questions.forEach((q, idx) => {
        if (Number(trialAnswers[idx]) === q.answer) score += 1;
      });
    }
    const passed = trialSubmitted && score >= trial.passScore;

    root.innerHTML = `
      <div style="max-width:740px;margin:0 auto;">
        <button class="btn btn-sm" id="backTrialsBtn" style="margin-bottom:1rem;">← Back to Trials</button>
        <div class="card card-ruled">
          <span class="pill">${escapeHtml(pillarById(trial.pillarId).name)} · Examination</span>
          <h1 class="section-title" style="margin-top:0.4rem;">${escapeHtml(trial.title)}</h1>
          <p class="section-subtitle">Pass threshold: ${trial.passScore} of ${trial.questions.length} correct.</p>

          ${
            trialSubmitted
              ? `<div class="stat-box" style="margin-top:1rem;border-color:${passed ? "var(--green-primary)" : "var(--danger)"};">
                  <strong>${passed ? "✦ Examination Passed — Verified Theory Crest Awarded!" : "Not Passed Yet — Review and Try Again"}</strong>
                  <div class="mono" style="margin-top:0.25rem;">Score: ${score} / ${trial.questions.length}</div>
                </div>`
              : ""
          }

          <div style="margin-top:1.25rem;display:flex;flex-direction:column;gap:1.1rem;">
            ${trial.questions
              .map(
                (q, idx) => `
              <div style="padding-bottom:1rem;border-bottom:1px solid var(--border);">
                <div style="font-weight:600;margin-bottom:0.5rem;">${idx + 1}. ${escapeHtml(q.q)}</div>
                <div style="display:flex;flex-direction:column;gap:0.35rem;">
                  ${q.options
                    .map((opt, optIdx) => {
                      const checked = Number(trialAnswers[idx]) === optIdx;
                      let highlight = "";
                      if (trialSubmitted) {
                        if (optIdx === q.answer) highlight = "background:var(--green-soft);border-color:var(--green-primary);";
                        else if (checked && optIdx !== q.answer) highlight = "background:rgba(140,59,50,0.1);border-color:var(--danger);";
                      }
                      return `<label style="display:flex;gap:0.5rem;align-items:center;padding:0.45rem 0.65rem;border:1px solid var(--border);border-radius:4px;cursor:pointer;${highlight}">
                        <input type="radio" name="q_${idx}" value="${optIdx}" ${checked ? "checked" : ""} ${trialSubmitted ? "disabled" : ""} />
                        <span>${escapeHtml(opt)}</span>
                      </label>`;
                    })
                    .join("")}
                </div>
                ${
                  trialSubmitted
                    ? `<div class="proof-note" style="margin-top:0.5rem;">${escapeHtml(q.explanation)}</div>`
                    : ""
                }
              </div>`
              )
              .join("")}
          </div>

          <div style="margin-top:1.2rem;display:flex;gap:0.6rem;">
            ${
              trialSubmitted
                ? `<button class="btn btn-primary" id="retryTrialBtn">Retake Examination</button>`
                : `<button class="btn btn-primary" id="submitTrialBtn">Submit Answers</button>`
            }
          </div>
        </div>
      </div>
    `;

    $("#backTrialsBtn").addEventListener("click", () => {
      activeTrialId = null;
      render();
    });

    root.querySelectorAll('input[type="radio"]').forEach((r) => {
      r.addEventListener("change", () => {
        const qIdx = r.name.replace("q_", "");
        trialAnswers[qIdx] = Number(r.value);
      });
    });

    $("#submitTrialBtn")?.addEventListener("click", () => {
      trialSubmitted = true;
      let s = 0;
      trial.questions.forEach((q, idx) => {
        if (Number(trialAnswers[idx]) === q.answer) s += 1;
      });
      if (s >= trial.passScore) {
        state.trials[trial.id] = {
          passed: true,
          score: s,
          total: trial.questions.length,
          date: new Date().toISOString().slice(0, 10)
        };
        persist();
      }
      render();
    });

    $("#retryTrialBtn")?.addEventListener("click", () => {
      trialAnswers = {};
      trialSubmitted = false;
      render();
    });
  }

  /* ===================== 5. LEADERBOARDS ===================== */
  function renderLeaderboardsView(root) {
    const metrics = RoundedScoring.computeProfileMetrics(pillars, canon, state);
    const topPillarEntry = Object.entries(metrics.pillarScores).sort((a, b) => b[1] - a[1])[0];
    const myRow = {
      name: `${state.profile.name} (You)`,
      pillars: metrics.activePillars,
      feats: metrics.totalDone,
      trials: metrics.passedTrials,
      score: metrics.roundedScore,
      topPillar: topPillarEntry && topPillarEntry[1] > 0 ? pillarById(topPillarEntry[0]).name : "—",
      isMe: true
    };

    const rows = [...SAMPLE_LEADERBOARD, myRow].sort((a, b) => b.score - a.score);

    root.innerHTML = `
      <div class="section-header">
        <div>
          <h1 class="section-title">All-Rounder Leaderboard</h1>
          <p class="section-subtitle">Rewards breadth across the Seven Arts alongside depth. Preview seeded locally until Google Apps Script sync is connected.</p>
        </div>
        <span class="pill pill-rank">Formula: (Feats×10 + Trials×25) × Breadth Bonus</span>
      </div>

      <div class="card" style="overflow-x:auto;">
        <table class="ledger-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Member</th>
              <th>Active Pillars</th>
              <th>Canon Feats</th>
              <th>Trials</th>
              <th>Strongest Pillar</th>
              <th>Rounded Score</th>
            </tr>
          </thead>
          <tbody>
            ${rows
              .map(
                (r, idx) => `
              <tr class="${r.isMe ? "highlight-me" : ""}">
                <td class="mono">${idx + 1}</td>
                <td>${escapeHtml(r.name)}</td>
                <td class="mono">${r.pillars} / 7</td>
                <td class="mono">${r.feats}</td>
                <td class="mono">${r.trials}</td>
                <td>${escapeHtml(r.topPillar)}</td>
                <td class="mono"><strong>${r.score}</strong></td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  /* ===================== MODALS ===================== */
  function showModal(html) {
    const modal = $("#modalRoot");
    modal.innerHTML = `<div class="modal-backdrop" id="modalBackdrop"><div class="modal-panel">${html}</div></div>`;
    modal.classList.remove("hidden");
    $("#modalBackdrop").addEventListener("click", (e) => {
      if (e.target.id === "modalBackdrop") closeModal();
    });
  }

  function closeModal() {
    $("#modalRoot").classList.add("hidden");
    $("#modalRoot").innerHTML = "";
    openDisciplineId = null;
  }

  function openDisciplineModal(discId) {
    openDisciplineId = discId;
    const disc = canon.find((d) => d.id === discId);
    if (!disc) return;
    const prog = RoundedScoring.getDisciplineProgress(disc, state.benchmarks);
    const relatedTrial = trials.find((t) => t.disciplineId === disc.id);

    showModal(`
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:1rem;margin-bottom:0.8rem;">
        <div>
          <span class="pill">${escapeHtml(pillarById(disc.pillarId).name)}</span>
          <span class="pill pill-rank" style="margin-left:0.3rem;">${prog.rank}</span>
          <h2 style="font-size:1.65rem;margin-top:0.35rem;">${escapeHtml(disc.name)}</h2>
          <p class="section-subtitle">${escapeHtml(disc.tagline)}</p>
        </div>
        <button class="btn btn-sm" id="closeModalBtn">Close</button>
      </div>

      ${
        relatedTrial
          ? `<div class="stat-box" style="margin-bottom:1rem;display:flex;justify-content:space-between;align-items:center;gap:0.75rem;">
              <div>
                <strong>Optional Knowledge Trial:</strong> ${escapeHtml(relatedTrial.title)}
              </div>
              <button class="btn btn-brass btn-sm" id="jumpTrialBtn">
                ${state.trials[relatedTrial.id]?.passed ? "✓ Passed" : "Take Trial"}
              </button>
            </div>`
          : ""
      }

      ${disc.tiers
        .map(
          (tier) => `
        <div class="tier-block">
          <div class="tier-header">
            <strong class="serif" style="font-size:1.05rem;">${tier.rank}</strong>
            <span class="mono" style="font-size:0.76rem;color:var(--ink-muted);">
              ${tier.benchmarks.filter((b) => state.benchmarks[b.id]?.done).length}/${tier.benchmarks.length}
            </span>
          </div>
          <ul class="tier-list">
            ${tier.benchmarks
              .map((b) => {
                const entry = state.benchmarks[b.id] || {};
                return `
                <li class="benchmark-row">
                  <input type="checkbox" data-bm-toggle="${b.id}" ${entry.done ? "checked" : ""} />
                  <div class="benchmark-main">
                    <div class="${entry.done ? "benchmark-done" : ""}">${escapeHtml(b.label)}</div>
                    ${
                      entry.note || entry.proofUrl
                        ? `<div class="proof-note">
                            ${entry.date ? `<span class="mono">[${escapeHtml(entry.date)}]</span> ` : ""}
                            ${escapeHtml(entry.note || "")}
                            ${entry.proofUrl ? ` · <a href="${escapeHtml(entry.proofUrl)}" target="_blank" rel="noopener">View Proof ↗</a>` : ""}
                          </div>`
                        : ""
                    }
                  </div>
                  <button class="btn btn-sm" data-bm-proof="${b.id}">${entry.note || entry.proofUrl ? "Edit Proof" : "+ Proof"}</button>
                </li>`;
              })
              .join("")}
          </ul>
        </div>`
        )
        .join("")}
    `);

    $("#closeModalBtn").addEventListener("click", closeModal);
    $("#jumpTrialBtn")?.addEventListener("click", () => {
      closeModal();
      currentView = "trials";
      activeTrialId = relatedTrial.id;
      trialAnswers = {};
      trialSubmitted = false;
      render();
    });

    document.querySelectorAll("[data-bm-toggle]").forEach((cb) => {
      cb.addEventListener("change", () => {
        const id = cb.dataset.bmToggle;
        const existing = state.benchmarks[id] || {};
        state.benchmarks[id] = {
          ...existing,
          done: cb.checked,
          date: cb.checked ? existing.date || new Date().toISOString().slice(0, 10) : existing.date
        };
        persist();
        render();
        openDisciplineModal(discId);
      });
    });

    document.querySelectorAll("[data-bm-proof]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.bmProof;
        const existing = state.benchmarks[id] || {};
        const note = prompt("Reflection or metric note (e.g., '21:40 at Autumn 5K'):", existing.note || "");
        if (note === null) return;
        const proofUrl = prompt("Optional photo or showcase link URL (leave blank if none):", existing.proofUrl || "");
        if (proofUrl === null) return;
        state.benchmarks[id] = {
          ...existing,
          done: true,
          date: existing.date || new Date().toISOString().slice(0, 10),
          note: note.trim(),
          proofUrl: proofUrl.trim()
        };
        persist();
        render();
        openDisciplineModal(discId);
      });
    });
  }

  function openProfileModal() {
    showModal(`
      <h2 style="font-size:1.5rem;margin-bottom:0.8rem;">Edit Profile</h2>
      <div class="form-group">
        <label for="profName">Display Name</label>
        <input class="input" id="profName" value="${escapeHtml(state.profile.name)}" />
      </div>
      <div class="form-group">
        <label for="profMotto">Personal Motto</label>
        <input class="input" id="profMotto" value="${escapeHtml(state.profile.motto)}" />
      </div>
      <div style="display:flex;justify-content:flex-end;gap:0.5rem;">
        <button class="btn" id="cancelProfBtn">Cancel</button>
        <button class="btn btn-primary" id="saveProfBtn">Save Profile</button>
      </div>
    `);
    $("#cancelProfBtn").addEventListener("click", closeModal);
    $("#saveProfBtn").addEventListener("click", () => {
      state.profile.name = $("#profName").value.trim() || "Guest Craftsman";
      state.profile.motto = $("#profMotto").value.trim();
      persist();
      closeModal();
      render();
    });
  }

  function openProposeModal() {
    showModal(`
      <h2 style="font-size:1.5rem;margin-bottom:0.35rem;">Propose a Workshop Discipline</h2>
      <p class="section-subtitle" style="margin-bottom:1rem;">Tag your pursuit to one of the 7 Pillars. Others can adopt it and upvote it toward Canonization.</p>
      <div class="form-group">
        <label for="wsPillar">Pillar</label>
        <select class="select" id="wsPillar">
          ${pillars.map((p) => `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join("")}
        </select>
      </div>
      <div class="form-group">
        <label for="wsName">Discipline Name</label>
        <input class="input" id="wsName" placeholder="e.g., Classical Guitar, Lockpicking, Beekeeping" />
      </div>
      <div class="form-group">
        <label for="wsTagline">Short Description</label>
        <input class="input" id="wsTagline" placeholder="One-line summary of the craft" />
      </div>
      <div class="form-group">
        <label for="wsMilestones">Starter Milestones (one per line)</label>
        <textarea class="textarea" id="wsMilestones" rows="4" placeholder="Complete first beginner milestone&#10;Complete intermediate feat&#10;Complete capstone project"></textarea>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:0.5rem;">
        <button class="btn" id="cancelWsBtn">Cancel</button>
        <button class="btn btn-primary" id="saveWsBtn">Add to Workshop</button>
      </div>
    `);
    $("#cancelWsBtn").addEventListener("click", closeModal);
    $("#saveWsBtn").addEventListener("click", () => {
      const name = $("#wsName").value.trim();
      if (!name) return;
      const milestones = $("#wsMilestones")
        .value.split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      const id = "ws-" + Date.now();
      state.workshop.unshift({
        id,
        pillarId: $("#wsPillar").value,
        name,
        author: state.profile.name,
        tagline: $("#wsTagline").value.trim() || "Community-proposed pursuit.",
        votes: 1,
        adopted: true,
        milestones: milestones.length ? milestones : ["Complete first foundational feat"]
      });
      state.votedWorkshopIds.push(id);
      persist();
      closeModal();
      render();
    });
  }

  function openSettingsModal() {
    showModal(`
      <h2 style="font-size:1.5rem;margin-bottom:0.35rem;">Cloud Sync (Google Apps Script)</h2>
      <p class="section-subtitle" style="margin-bottom:1rem;">
        Rounded runs 100% locally in your browser today. When you deploy <code>backend/Code.gs</code> on <strong>script.google.com</strong>, paste your Web App URL below to enable Google Sheets sync &amp; live leaderboards.
      </p>
      <div class="form-group">
        <label for="scriptUrlInput">Apps Script Web App URL (Phase 2)</label>
        <input class="input mono" id="scriptUrlInput" placeholder="https://script.google.com/macros/s/.../exec" value="${escapeHtml(state.profile.appsScriptUrl || "")}" />
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;margin-top:1rem;">
        <button class="btn btn-sm" id="resetLocalBtn" style="color:var(--danger);">Reset Local Data</button>
        <div style="display:flex;gap:0.5rem;">
          <button class="btn" id="cancelSyncBtn">Close</button>
          <button class="btn btn-primary" id="saveSyncBtn">Save URL</button>
        </div>
      </div>
    `);
    $("#cancelSyncBtn").addEventListener("click", closeModal);
    $("#saveSyncBtn").addEventListener("click", () => {
      state.profile.appsScriptUrl = $("#scriptUrlInput").value.trim();
      persist();
      closeModal();
    });
    $("#resetLocalBtn").addEventListener("click", () => {
      if (!confirm("Reset all local Rounded progress on this device?")) return;
      state = RoundedState.createDefaultState();
      persist();
      closeModal();
      render();
    });
  }

  function handleImportJson(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = JSON.parse(reader.result);
        state = Object.assign(RoundedState.createDefaultState(), imported);
        persist();
        render();
      } catch {
        alert("Could not parse ledger JSON file.");
      }
    };
    reader.readAsText(file);
  }

  document.addEventListener("DOMContentLoaded", init);
})();
