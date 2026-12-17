/**
 * Rounded — Seven Arts Assessment Scoring, Archetype & Recommendations Engine
 */
window.RoundedReport = (function () {
  function getPillarRank(pct) {
    if (pct >= 88) return "Master";
    if (pct >= 70) return "Craftsman";
    if (pct >= 45) return "Journeyman";
    if (pct >= 20) return "Apprentice";
    return "Curious";
  }

  function getOverallTitle(score) {
    if (score >= 83) return { title: "The Renaissance Ideal", tagline: "Rare breadth and depth across all Seven Arts." };
    if (score >= 65) return { title: "The Renaissance Craftsman", tagline: "Substantial capability across multiple pillars with genuine mastery." };
    if (score >= 45) return { title: "The Well-Rounded Journeyman", tagline: "Solid footing across life's domains with clear momentum toward mastery." };
    if (score >= 25) return { title: "The Emerging Apprentice", tagline: "Promising strengths emerging alongside rich territory ready to explore." };
    return { title: "The Awakened Curious", tagline: "Standing at the threshold of the Seven Arts—every pillar is open ground." };
  }

  function getArchetype(sortedPillars, balanceIndex, averageScore) {
    if (balanceIndex >= 82 && averageScore >= 55) {
      return {
        name: "The Harmonious All-Rounder",
        summary: "Your compass forms a remarkably even heptagon—you cultivate mind, body, craft, and hearth in rare proportion."
      };
    }

    const top1 = sortedPillars[0].pillarId;
    const top2 = sortedPillars[1].pillarId;
    const pair = [top1, top2].sort().join("+");

    const pairMap = {
      "arts+science": {
        name: "The Da Vinci Tinkerer",
        summary: "You bridge analytical systems with expressive art—drawn to both how things work and how they move people."
      },
      "body+letters": {
        name: "The Philosopher-Athlete",
        summary: "You unite classical physical discipline with deep reading and reflection—mind and body trained in tandem."
      },
      "body+field": {
        name: "The Wayfarer",
        summary: "Strongest outdoors and in motion—built for endurance, terrain, and self-reliance beyond the pavement."
      },
      "craft+field": {
        name: "The Homestead Maker",
        summary: "Grounded, resourceful, and hands-on—equally at home shaping wood, fixing gear, and working the land."
      },
      "craft+science": {
        name: "The Master Engineer",
        summary: "First-principles thinking paired with real-world fabrication—you don't just understand systems, you build them."
      },
      "arts+letters": {
        name: "The Humanist",
        summary: "Steeped in language, story, music, and form—carrying the classical liberal arts tradition forward."
      },
      "hearth+letters": {
        name: "The Steward-Scholar",
        summary: "Thoughtful, hospitable, and grounded—combining deep study with care for home, table, and community."
      },
      "craft+hearth": {
        name: "The Guild Steward",
        summary: "Practical mastery inside and outside the home—reliable with tools, kitchen, finances, and hospitality."
      },
      "body+craft": {
        name: "The Ironwright",
        summary: "Tactile strength meets skilled hands—disciplined in physical conditioning and tangible craftsmanship."
      },
      "arts+hearth": {
        name: "The Artisan Host",
        summary: "You bring beauty, warmth, and sensory craft to everyday life—through music, visual eye, and table."
      }
    };

    if (pairMap[pair]) return pairMap[pair];

    return {
      name: `The ${sortedPillars[0].pillar.shortName} & ${sortedPillars[1].pillar.shortName} Specialist`,
      summary: `Your strongest footing lies in ${sortedPillars[0].pillar.name} and ${sortedPillars[1].pillar.name}, giving you a strong anchor from which to widen your compass.`
    };
  }

  function evaluate(pillars, assessmentData, answers) {
    const pillarResults = [];
    const knowledgeChecks = [];

    assessmentData.pillars.forEach((section) => {
      const pillar = pillars.find((p) => p.id === section.pillarId);
      let earned = 0;
      let max = 0;

      section.questions.forEach((q) => {
        const chosen = answers[q.id];
        if (q.type === "scale") {
          max += 4;
          if (chosen !== undefined && q.options[chosen]) {
            earned += q.options[chosen].score;
          }
        } else if (q.type === "knowledge") {
          max += 4;
          const correct = chosen !== undefined && Number(chosen) === q.answer;
          if (correct) earned += 4;
          knowledgeChecks.push({
            pillar,
            question: q.prompt,
            chosenLabel: chosen !== undefined ? q.options[chosen] : "Unanswered",
            correctLabel: q.options[q.answer],
            correct,
            explanation: q.explanation
          });
        }
      });

      const pct = max > 0 ? Math.round((earned / max) * 100) : 0;
      const rank = getPillarRank(pct);
      const tierKey = pct <= 35 ? "low" : pct <= 70 ? "mid" : "high";

      pillarResults.push({
        pillarId: section.pillarId,
        pillar,
        earned,
        max,
        pct,
        rank,
        tierKey,
        suggestions: section.suggestions[tierKey] || []
      });
    });

    const scoresArr = pillarResults.map((r) => r.pct);
    const averageScore = scoresArr.reduce((a, b) => a + b, 0) / scoresArr.length;
    const variance =
      scoresArr.reduce((sum, s) => sum + Math.pow(s - averageScore, 2), 0) / scoresArr.length;
    const stdDev = Math.sqrt(variance);
    const balanceIndex = Math.max(0, Math.min(100, Math.round(100 - stdDev * 2.1)));

    // Overall Renaissance Score blends Depth (average) + Balance (evenness across all 7)
    const renaissanceScore = Math.round(
      averageScore * 0.72 + averageScore * (balanceIndex / 100) * 0.28
    );

    const sortedDesc = [...pillarResults].sort((a, b) => b.pct - a.pct);
    const strengths = sortedDesc.slice(0, 2);
    const weakSpots = [...sortedDesc].reverse().slice(0, 2);

    const overallTitle = getOverallTitle(renaissanceScore);
    const archetype = getArchetype(sortedDesc, balanceIndex, averageScore);
    const knowledgeCorrect = knowledgeChecks.filter((k) => k.correct).length;

    const pillarScoresMap = {};
    pillarResults.forEach((r) => {
      pillarScoresMap[r.pillarId] = r.pct;
    });

    return {
      pillarResults,
      pillarScoresMap,
      averageScore: Math.round(averageScore),
      balanceIndex,
      renaissanceScore,
      overallTitle,
      archetype,
      strengths,
      weakSpots,
      knowledgeChecks,
      knowledgeCorrect
    };
  }

  return { evaluate, getPillarRank };
})();
