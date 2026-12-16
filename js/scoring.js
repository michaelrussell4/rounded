/**
 * Rounded — Mastery Ranks, Breadth-Weighted Scoring, and Guild Seals
 */
window.RoundedScoring = (function () {
  const RANK_ORDER = ["Unranked", "Apprentice", "Journeyman", "Craftsman", "Master"];

  function getDisciplineProgress(discipline, benchmarksMap) {
    let total = 0;
    let completed = 0;
    let highestRankIndex = 0;

    discipline.tiers.forEach((tier, idx) => {
      const tierTotal = tier.benchmarks.length;
      const tierDone = tier.benchmarks.filter((b) => benchmarksMap[b.id]?.done).length;
      total += tierTotal;
      completed += tierDone;
      // Unlocking a rank requires at least 2 of 3 benchmarks in that tier
      if (tierDone >= Math.ceil(tierTotal * 0.66)) {
        highestRankIndex = idx + 1;
      }
    });

    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return {
      completed,
      total,
      pct,
      rankIndex: highestRankIndex,
      rank: RANK_ORDER[highestRankIndex]
    };
  }

  function computeProfileMetrics(pillars, canon, state) {
    const pillarStats = {};
    pillars.forEach((p) => {
      pillarStats[p.id] = { totalBenchmarks: 0, doneBenchmarks: 0, pct: 0, active: false };
    });

    let totalDone = 0;
    let maxRankIndex = 0;
    const activeDisciplines = [];

    canon.forEach((disc) => {
      const prog = getDisciplineProgress(disc, state.benchmarks);
      const ps = pillarStats[disc.pillarId];
      if (ps) {
        ps.totalBenchmarks += prog.total;
        ps.doneBenchmarks += prog.completed;
        if (prog.completed > 0) ps.active = true;
      }
      totalDone += prog.completed;
      if (prog.rankIndex > maxRankIndex) maxRankIndex = prog.rankIndex;
      if (prog.completed > 0) {
        activeDisciplines.push({ discipline: disc, progress: prog });
      }
    });

    const pillarScores = {};
    let activePillars = 0;
    pillars.forEach((p) => {
      const ps = pillarStats[p.id];
      const pct = ps.totalBenchmarks > 0 ? (ps.doneBenchmarks / ps.totalBenchmarks) * 100 : 0;
      ps.pct = pct;
      pillarScores[p.id] = pct;
      if (ps.active) activePillars += 1;
    });

    const passedTrials = Object.values(state.trials || {}).filter((t) => t.passed).length;

    let totalHours = 0;
    Object.values(state.logs || {}).forEach((entries) => {
      (entries || []).forEach((e) => {
        totalHours += Number(e.hours) || 0;
      });
    });

    // Breadth Multiplier: rewards spreading growth across multiple Pillars (1.0x -> 1.6x)
    const breadthMultiplier = 1 + Math.max(0, activePillars - 1) * 0.1;
    const rawPoints = totalDone * 10 + passedTrials * 25;
    const roundedScore = Math.round(rawPoints * breadthMultiplier);

    const seals = [
      {
        id: "first-mark",
        name: "First Mark",
        desc: "Complete your first Canon benchmark.",
        unlocked: totalDone >= 1
      },
      {
        id: "balanced-compass",
        name: "Balanced Compass",
        desc: "Make progress in at least 4 of the 7 Pillars.",
        unlocked: activePillars >= 4
      },
      {
        id: "sevenfold",
        name: "The Seven Arts",
        desc: "Record progress in all 7 Pillars.",
        unlocked: activePillars === 7
      },
      {
        id: "examined-scholar",
        name: "Examined Scholar",
        desc: "Pass a verified Knowledge Trial.",
        unlocked: passedTrials >= 1
      },
      {
        id: "craftsman-seal",
        name: "Craftsman's Seal",
        desc: "Reach Craftsman rank or higher in any discipline.",
        unlocked: maxRankIndex >= 3
      }
    ];

    return {
      pillarScores,
      pillarStats,
      activePillars,
      totalDone,
      totalHours: Math.round(totalHours * 10) / 10,
      passedTrials,
      breadthMultiplier,
      roundedScore,
      activeDisciplines,
      seals
    };
  }

  return { getDisciplineProgress, computeProfileMetrics, RANK_ORDER };
})();
