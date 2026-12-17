/**
 * Rounded — Seven Arts Assessment & Renaissance Gauge Controller
 * 100% client-side, zero-account, saves progress automatically to localStorage.
 */
(function () {
  const STORAGE_KEY = "rounded_assessment_v1";

  let pillars = [];
  let assessment = null;
  let state = loadState();
  let currentView = "intro"; // intro | quiz | report
  let currentSectionIndex = 0;

  const $ = (sel) => document.querySelector(sel);

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { name: "", answers: {}, completed: false };
      return Object.assign({ name: "", answers: {}, completed: false }, JSON.parse(raw));
    } catch {
      return { name: "", answers: {}, completed: false };
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    updateHeaderProgress();
  }

  function escapeHtml(str = "") {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getTotalQuestions() {
    if (!assessment) return 42;
    return assessment.pillars.reduce((sum, s) => sum + s.questions.length, 0);
  }

  function getAnsweredCount() {
    return Object.keys(state.answers || {}).length;
  }

  function getSectionAnsweredCount(section) {
    return section.questions.filter((q) => state.answers[q.id] !== undefined).length;
  }

  function showToast(msg) {
    const existing = $(".toast");
    if (existing) existing.remove();
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2600);
  }

  function updateHeaderProgress() {
    const pill = $("#headerProgressPill");
    if (!pill) return;
    pill.textContent = `${getAnsweredCount()} / ${getTotalQuestions()} Answered`;
  }

  function updateNavHighlight() {
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === currentView);
    });
  }

  async function init() {
    const [pRes, aRes] = await Promise.all([
      fetch("data/pillars.json"),
      fetch("data/assessment.json")
    ]);
    pillars = await pRes.json();
    assessment = await aRes.json();

    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentView = btn.dataset.view;
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    $("#brandHome").addEventListener("click", () => {
      currentView = "intro";
      render();
    });

    updateHeaderProgress();
    render();
  }

  function render() {
    updateNavHighlight();
    const root = $("#appRoot");
    if (currentView === "intro") renderIntro(root);
    else if (currentView === "quiz") renderQuiz(root);
    else if (currentView === "report") renderReport(root);
  }

  /* ===================== 1. INTRO / OVERVIEW ===================== */
  function renderIntro(root) {
    const answered = getAnsweredCount();
    const total = getTotalQuestions();

    root.innerHTML = `
      <section class="card card-ruled intro-hero">
        <div class="intro-hero-top">
          <img src="assets/logo.svg" alt="Rounded Seven-Letter Heptagon Emblem" width="88" height="88" class="intro-emblem" />
          <div>
            <span class="pill pill-rank">42 Questions · 7 Classical Pillars · ~5 Minutes</span>
            <h1 class="section-title" style="font-size:2.3rem;margin-top:0.45rem;">How Well-Rounded Are You?</h1>
            <p class="section-subtitle" style="font-size:1rem;max-width:640px;margin-top:0.35rem;">
              Measure your breadth and depth across the <strong>Seven Arts</strong>—from athletics, craft, and fieldcraft to letters, science, music, and hearth. Receive your 7-point Da Vinci Compass, Renaissance archetype, strengths, blind spots, and concrete next steps.
            </p>
          </div>
        </div>

        <div class="intro-cta-bar">
          <div class="form-group" style="margin:0;min-width:240px;flex:1;max-width:320px;">
            <label for="takerName">Your Name (optional, for your report)</label>
            <input class="input" id="takerName" placeholder="e.g., Leonardo, Mike, Clara..." value="${escapeHtml(state.name)}" />
          </div>
          <div style="display:flex;gap:0.6rem;flex-wrap:wrap;align-items:flex-end;">
            <button class="btn btn-primary" id="startQuizBtn" style="padding:0.65rem 1.3rem;font-size:0.95rem;">
              ${answered > 0 && answered < total ? `Resume Assessment (${answered}/${total}) →` : answered === total ? "Review / Edit Answers →" : "Begin the Assessment →"}
            </button>
            ${
              answered > 0
                ? `<button class="btn btn-brass" id="viewReportBtn" style="padding:0.65rem 1.1rem;">View Current Report</button>`
                : ""
            }
          </div>
        </div>
      </section>

      <section style="margin-top:1.75rem;">
        <div class="section-header">
          <div>
            <h2 class="section-title">The Seven Arts</h2>
            <p class="section-subtitle">Grounded in the classical Liberal Arts, Mechanical Arts, and Gymnastike—echoed in the seven letters of R·O·U·N·D·E·D.</p>
          </div>
        </div>

        <div class="grid-3">
          ${pillars
            .map(
              (p, idx) => `
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="pill mono">0${idx + 1} · ${escapeHtml(p.classicalRoot)}</span>
                <span class="pill pill-rank">${"ROUNDED"[idx]}</span>
              </div>
              <h3 style="font-size:1.3rem;margin-top:0.5rem;">${escapeHtml(p.name)}</h3>
              <p style="font-size:0.86rem;color:var(--ink-secondary);margin:0.25rem 0 0.65rem;">${escapeHtml(p.motto)}</p>
              <div style="font-size:0.78rem;color:var(--ink-muted);">
                ${p.examples.map((ex) => `<span style="margin-right:0.45rem;">· ${escapeHtml(ex)}</span>`).join("")}
              </div>
            </div>`
            )
            .join("")}
        </div>
      </section>
    `;

    $("#takerName").addEventListener("input", (e) => {
      state.name = e.target.value;
      saveState();
    });

    $("#startQuizBtn").addEventListener("click", () => {
      // Jump to first incomplete section if resuming
      const firstIncomplete = assessment.pillars.findIndex(
        (sec) => getSectionAnsweredCount(sec) < sec.questions.length
      );
      currentSectionIndex = firstIncomplete >= 0 ? firstIncomplete : 0;
      currentView = "quiz";
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    $("#viewReportBtn")?.addEventListener("click", () => {
      currentView = "report";
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ===================== 2. GUIDED 7-SECTION QUIZ ===================== */
  function renderQuiz(root) {
    const section = assessment.pillars[currentSectionIndex];
    const pillar = pillars.find((p) => p.id === section.pillarId);
    const total = getTotalQuestions();
    const answered = getAnsweredCount();
    const pct = Math.round((answered / total) * 100);
    const isLast = currentSectionIndex === assessment.pillars.length - 1;

    root.innerHTML = `
      <div class="quiz-shell">
        <div class="card" style="margin-bottom:1rem;padding:0.9rem 1.1rem;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;flex-wrap:wrap;gap:0.5rem;">
            <span style="font-size:0.82rem;color:var(--ink-secondary);">
              Pillar <strong>${currentSectionIndex + 1} of 7</strong> — ${escapeHtml(pillar.name)}
            </span>
            <span class="mono" style="font-size:0.8rem;color:var(--ink-muted);">${answered}/${total} answered (${pct}%)</span>
          </div>
          <div class="progress-track" style="margin-bottom:0.75rem;">
            <div class="progress-fill" style="width:${pct}%"></div>
          </div>
          <div class="stepper-row">
            ${assessment.pillars
              .map((sec, idx) => {
                const p = pillars.find((x) => x.id === sec.pillarId);
                const done = getSectionAnsweredCount(sec) === sec.questions.length;
                return `<button class="stepper-btn ${idx === currentSectionIndex ? "active" : ""} ${done ? "done" : ""}" data-jump-sec="${idx}">
                  <span>${done ? "✓" : idx + 1}.</span> ${escapeHtml(p.shortName)}
                </button>`;
              })
              .join("")}
          </div>
        </div>

        <div class="card card-ruled" style="margin-bottom:1.1rem;">
          <span class="pill">${escapeHtml(pillar.classicalRoot)} · Pillar ${currentSectionIndex + 1} of 7</span>
          <h1 class="section-title" style="margin-top:0.35rem;">${escapeHtml(pillar.name)}</h1>
          <p class="section-subtitle">${escapeHtml(section.intro)}</p>
        </div>

        <div class="quiz-questions">
          ${section.questions
            .map((q, qIdx) => {
              const isKnowledge = q.type === "knowledge";
              const chosen = state.answers[q.id];
              return `
              <div class="card question-card ${isKnowledge ? "question-knowledge" : ""}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;margin-bottom:0.4rem;">
                  <span class="pill ${isKnowledge ? "pill-rank" : ""}">
                    ${isKnowledge ? "✦ Knowledge Check" : `Question ${qIdx + 1} of 5`}
                  </span>
                  ${chosen !== undefined ? `<span class="mono" style="font-size:0.74rem;color:var(--green-primary);">✓ Saved</span>` : ""}
                </div>
                <h3 class="question-prompt">${escapeHtml(q.prompt)}</h3>
                <div class="option-list">
                  ${q.options
                    .map((opt, optIdx) => {
                      const label = isKnowledge ? opt : opt.label;
                      const selected = Number(chosen) === optIdx;
                      return `
                      <label class="option-item ${selected ? "selected" : ""}">
                        <input type="radio" name="${q.id}" value="${optIdx}" ${selected ? "checked" : ""} />
                        <span>${escapeHtml(label)}</span>
                      </label>`;
                    })
                    .join("")}
                </div>
              </div>`;
            })
            .join("")}
        </div>

        <div class="quiz-footer-nav">
          <button class="btn" id="prevSecBtn" ${currentSectionIndex === 0 ? "disabled" : ""}>← Previous Pillar</button>
          <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
            ${
              !isLast
                ? `<button class="btn btn-primary" id="nextSecBtn">Next: ${escapeHtml(pillars[currentSectionIndex + 1].shortName)} →</button>`
                : `<button class="btn btn-primary" id="finishQuizBtn">Generate My Renaissance Report →</button>`
            }
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll("[data-jump-sec]").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentSectionIndex = Number(btn.dataset.jumpSec);
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });

    root.querySelectorAll('input[type="radio"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        state.answers[radio.name] = Number(radio.value);
        saveState();
        // Update visual selection without losing scroll position
        const container = radio.closest(".option-list");
        container.querySelectorAll(".option-item").forEach((lbl) => lbl.classList.remove("selected"));
        radio.closest(".option-item").classList.add("selected");
        const card = radio.closest(".question-card");
        const badgeRow = card.querySelector(".mono");
        if (!badgeRow) {
          const top = card.firstElementChild;
          const span = document.createElement("span");
          span.className = "mono";
          span.style.cssText = "font-size:0.74rem;color:var(--green-primary);";
          span.textContent = "✓ Saved";
          top.appendChild(span);
        }
        // Update progress bar live
        const newAns = getAnsweredCount();
        const newPct = Math.round((newAns / getTotalQuestions()) * 100);
        const fill = $(".progress-fill");
        if (fill) fill.style.width = `${newPct}%`;
      });
    });

    $("#prevSecBtn")?.addEventListener("click", () => {
      if (currentSectionIndex > 0) {
        currentSectionIndex -= 1;
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });

    $("#nextSecBtn")?.addEventListener("click", () => {
      currentSectionIndex += 1;
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    $("#finishQuizBtn")?.addEventListener("click", () => {
      const unanswered = getTotalQuestions() - getAnsweredCount();
      if (unanswered > 0) {
        const proceed = confirm(
          `You still have ${unanswered} unanswered question(s). Unanswered items score 0. View your report anyway?`
        );
        if (!proceed) return;
      }
      state.completed = true;
      saveState();
      currentView = "report";
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ===================== 3. RENAISSANCE REPORT ===================== */
  function renderReport(root) {
    const answered = getAnsweredCount();
    if (answered === 0) {
      root.innerHTML = `
        <div class="card" style="text-align:center;padding:2.5rem;max-width:600px;margin:1rem auto;">
          <h2 class="section-title">No Assessment Recorded Yet</h2>
          <p class="section-subtitle" style="margin:0.5rem 0 1.25rem;">Complete the 42-question Seven Arts Assessment to unlock your Renaissance Compass, Archetype, and personalized growth roadmap.</p>
          <button class="btn btn-primary" id="reportGoQuizBtn">Begin the Assessment →</button>
        </div>
      `;
      $("#reportGoQuizBtn").addEventListener("click", () => {
        currentSectionIndex = 0;
        currentView = "quiz";
        render();
      });
      return;
    }

    const report = RoundedReport.evaluate(pillars, assessment, state.answers);
    const displayName = (state.name || "").trim() || "Renaissance Explorer";

    root.innerHTML = `
      <section class="dashboard-hero">
        <div class="card card-ruled">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:0.75rem;flex-wrap:wrap;">
            <div>
              <span class="pill pill-rank">${escapeHtml(report.overallTitle.title)}</span>
              <h1 class="section-title" style="margin-top:0.4rem;">${escapeHtml(displayName)}</h1>
              <p class="section-subtitle">${escapeHtml(report.overallTitle.tagline)}</p>
            </div>
            <div class="score-medallion" title="Overall Renaissance Score (0-100)">
              <span class="score-medallion-num">${report.renaissanceScore}</span>
              <span class="score-medallion-sub">/ 100</span>
            </div>
          </div>

          <div class="archetype-box">
            <div style="font-size:0.72rem;text-transform:uppercase;letter-spacing:0.1em;color:var(--brass);font-weight:600;">Your Archetype</div>
            <h2 style="font-size:1.45rem;margin-top:0.15rem;">${escapeHtml(report.archetype.name)}</h2>
            <p style="font-size:0.88rem;color:var(--ink-secondary);margin-top:0.25rem;">${escapeHtml(report.archetype.summary)}</p>
          </div>

          <div class="stat-strip">
            <div class="stat-box">
              <div class="stat-label">Depth Avg</div>
              <div class="stat-value">${report.averageScore}%</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">Balance Index</div>
              <div class="stat-value">${report.balanceIndex}%</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">Knowledge</div>
              <div class="stat-value">${report.knowledgeCorrect} / 7</div>
            </div>
          </div>

          <div class="no-print" style="margin-top:1.25rem;display:flex;gap:0.5rem;flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" id="copyReportBtn">Copy Shareable Summary</button>
            <button class="btn btn-brass btn-sm" id="printReportBtn">Print / Save PDF</button>
            <button class="btn btn-sm" id="adjustAnswersBtn">Adjust Answers</button>
            <button class="btn btn-sm" id="retakeFreshBtn" style="color:var(--danger);">Start Over</button>
          </div>
        </div>

        <div class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div>
              <h2 style="font-size:1.35rem;">Your Seven Arts Compass</h2>
              <p class="section-subtitle">Shape reflects both breadth and depth across all seven pillars</p>
            </div>
            <span class="pill mono">${answered}/${getTotalQuestions()}</span>
          </div>
          <div class="compass-wrap">
            ${RoundedRadar.render(pillars, report.pillarScoresMap)}
          </div>
        </div>
      </section>

      <section class="grid-2" style="margin-bottom:1.5rem;">
        <div class="card" style="border-left:4px solid var(--green-primary);">
          <span class="pill pill-verified">✦ Greatest Strengths</span>
          <h2 style="font-size:1.45rem;margin-top:0.4rem;">Your Strongest Pillars</h2>
          <p class="section-subtitle" style="margin-bottom:0.9rem;">Where your foundation is already deepest—build on these and mentor others.</p>
          ${report.strengths
            .map(
              (r) => `
            <div class="highlight-pillar-row">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong class="serif" style="font-size:1.15rem;">${escapeHtml(r.pillar.name)}</strong>
                <span class="pill pill-rank">${r.rank} · ${r.pct}%</span>
              </div>
              <p style="font-size:0.84rem;color:var(--ink-secondary);margin-top:0.25rem;">${escapeHtml(r.suggestions[0] || "")}</p>
            </div>`
            )
            .join("")}
        </div>

        <div class="card" style="border-left:4px solid var(--brass);">
          <span class="pill pill-rank">△ Blind Spots &amp; Highest-Leverage Growth</span>
          <h2 style="font-size:1.45rem;margin-top:0.4rem;">Where to Grow Next</h2>
          <p class="section-subtitle" style="margin-bottom:0.9rem;">Raising your lowest two pillars lifts your Balance Index and overall Renaissance Score fastest.</p>
          ${report.weakSpots
            .map(
              (r) => `
            <div class="highlight-pillar-row">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong class="serif" style="font-size:1.15rem;">${escapeHtml(r.pillar.name)}</strong>
                <span class="pill mono">${r.rank} · ${r.pct}%</span>
              </div>
              <ul class="suggestion-list">
                ${r.suggestions.slice(0, 2).map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
              </ul>
            </div>`
            )
            .join("")}
        </div>
      </section>

      <section style="margin-bottom:1.5rem;">
        <div class="section-header">
          <div>
            <h2 class="section-title">Full Seven Arts Breakdown &amp; Roadmap</h2>
            <p class="section-subtitle">Tailored next steps calibrated to your current tier in every pillar.</p>
          </div>
        </div>

        <div class="grid-2">
          ${report.pillarResults
            .map(
              (r, idx) => `
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
                <div>
                  <span class="pill mono">${escapeHtml(r.pillar.classicalRoot)}</span>
                  <h3 style="font-size:1.3rem;margin-top:0.35rem;">${escapeHtml(r.pillar.name)}</h3>
                </div>
                <div style="text-align:right;">
                  <span class="pill pill-rank">${r.rank}</span>
                  <div class="mono" style="font-size:0.9rem;font-weight:600;color:var(--green-deep);margin-top:0.2rem;">${r.pct}%</div>
                </div>
              </div>
              <div class="progress-track" style="margin:0.65rem 0 0.8rem;">
                <div class="progress-fill" style="width:${r.pct}%"></div>
              </div>
              <div style="font-size:0.78rem;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;color:var(--ink-muted);margin-bottom:0.35rem;">
                Suggested Next Steps
              </div>
              <ul class="suggestion-list">
                ${r.suggestions.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
              </ul>
              <div class="no-print" style="margin-top:0.75rem;">
                <button class="btn btn-sm" data-edit-pillar="${idx}">Edit ${escapeHtml(r.pillar.shortName)} Answers</button>
              </div>
            </div>`
            )
            .join("")}
        </div>
      </section>

      <section>
        <div class="section-header">
          <div>
            <h2 class="section-title">Knowledge Checks Review (${report.knowledgeCorrect} / 7)</h2>
            <p class="section-subtitle">How you fared on the real-world literacy check in each of the Seven Arts.</p>
          </div>
        </div>

        <div class="grid-2">
          ${report.knowledgeChecks
            .map(
              (k) => `
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.35rem;">
                <span class="pill">${escapeHtml(k.pillar.name)}</span>
                <span class="pill ${k.correct ? "pill-verified" : ""}" style="${k.correct ? "" : "border-color:var(--danger);color:var(--danger);"}">
                  ${k.correct ? "✓ Correct" : "✗ Missed"}
                </span>
              </div>
              <p style="font-weight:600;font-size:0.9rem;margin-bottom:0.35rem;">${escapeHtml(k.question.replace(/^Knowledge Check:\s*/i, ""))}</p>
              <div style="font-size:0.82rem;color:var(--ink-secondary);margin-bottom:0.35rem;">
                <strong>Answer:</strong> ${escapeHtml(k.correctLabel)}
              </div>
              <div class="proof-note">${escapeHtml(k.explanation)}</div>
            </div>`
            )
            .join("")}
        </div>
      </section>
    `;

    $("#copyReportBtn").addEventListener("click", () => copyShareReport(displayName, report));
    $("#printReportBtn").addEventListener("click", () => window.print());
    $("#adjustAnswersBtn").addEventListener("click", () => {
      currentSectionIndex = 0;
      currentView = "quiz";
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    $("#retakeFreshBtn").addEventListener("click", () => {
      if (!confirm("Clear all answers and start a fresh assessment?")) return;
      state = { name: state.name, answers: {}, completed: false };
      saveState();
      currentSectionIndex = 0;
      currentView = "quiz";
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    root.querySelectorAll("[data-edit-pillar]").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentSectionIndex = Number(btn.dataset.editPillar);
        currentView = "quiz";
        render();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
  }

  function copyShareReport(displayName, report) {
    const lines = [
      `R·O·U·N·D·E·D — Seven Arts Assessment`,
      `${displayName} · ${report.overallTitle.title} (${report.renaissanceScore}/100)`,
      `Archetype: ${report.archetype.name}`,
      `Depth Avg: ${report.averageScore}% | Balance: ${report.balanceIndex}% | Knowledge: ${report.knowledgeCorrect}/7`,
      "",
      "The Seven Arts:"
    ];
    report.pillarResults.forEach((r) => {
      lines.push(`• ${r.pillar.name}: ${r.pct}% (${r.rank})`);
    });
    lines.push(
      "",
      `Strengths: ${report.strengths.map((s) => s.pillar.shortName).join(" & ")}`,
      `Next Focus: ${report.weakSpots.map((w) => w.pillar.shortName).join(" & ")}`
    );
    const text = lines.join("\n");
    navigator.clipboard?.writeText(text).then(
      () => showToast("Copied Renaissance Report to clipboard!"),
      () => prompt("Copy your Rounded Report:", text)
    );
  }

  document.addEventListener("DOMContentLoaded", init);
})();
