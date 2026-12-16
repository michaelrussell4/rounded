/**
 * Rounded — Local-First State Manager
 * Stores user profile, completed Canon benchmarks (with proof notes/photos),
 * passed Knowledge Trials, and Workshop community/personal pursuits in localStorage.
 */
window.RoundedState = (function () {
  const STORAGE_KEY = "rounded_ledger_v1";

  const DEFAULT_WORKSHOP = [
    {
      id: "ws-bookbinding",
      pillarId: "craft",
      name: "Traditional Bookbinding",
      author: "Clara M.",
      tagline: "Hand-sewn signatures, linen thread, and case-bound commonplace books.",
      votes: 8,
      adopted: false,
      milestones: [
        "Bind a pamphlet-stitched pocket notebook",
        "Sew a kettle-stitched multi-signature text block",
        "Complete a cloth-bound hardcover commonplace book"
      ]
    },
    {
      id: "ws-archery",
      pillarId: "field",
      name: "Traditional Archery",
      author: "Daniel K.",
      tagline: "Instinctive form, anchor consistency, and recurve or longbow craft.",
      votes: 11,
      adopted: false,
      milestones: [
        "Establish safe range form and consistent anchor point",
        "Group 6 arrows inside an 8-inch ring at 20 yards",
        "Fletch or tune your own set of arrows"
      ]
    },
    {
      id: "ws-astronomy",
      pillarId: "science",
      name: "Backyard Astronomy",
      author: "Eleanor R.",
      tagline: "Constellation literacy, star-hopping, and deep-sky observation.",
      votes: 6,
      adopted: false,
      milestones: [
        "Identify 15 major constellations by naked eye across two seasons",
        "Log 20 Messier objects through binoculars or telescope",
        "Sketch lunar craters or planetary features from the eyepiece"
      ]
    }
  ];

  function createDefaultState() {
    return {
      profile: {
        name: "Guest Craftsman",
        motto: "Curious in many things, steady in craft.",
        appsScriptUrl: ""
      },
      // { [benchmarkId]: { done: true, date: "YYYY-MM-DD", note: "", proofUrl: "" } }
      benchmarks: {},
      // { [trialId]: { passed: true, score: 4, total: 4, date: "YYYY-MM-DD" } }
      trials: {},
      // { [disciplineId]: { owned: { [itemLabel]: true }, custom: [string] } }
      kit: {},
      // { [disciplineId]: [{ id, date, hours, note }] }
      logs: {},
      // Community & personal uncanonized pursuits
      workshop: JSON.parse(JSON.stringify(DEFAULT_WORKSHOP)),
      // { [workshopId]: { [milestoneIndex]: true } }
      workshopProgress: {},
      votedWorkshopIds: []
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      return Object.assign(createDefaultState(), parsed);
    } catch {
      return createDefaultState();
    }
  }

  function save(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function exportJson(state) {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rounded-ledger-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return { load, save, exportJson, createDefaultState };
})();
