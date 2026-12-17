(function () {
  "use strict";

  window.ME = window.ME || {};

  const LEVELS = [
    {
      id: 1,
      name: "First Contact",
      difficulty: "Easy",
      description: "Early-warning sensors detect an incoming meteor shower around the central orbital hub.",
      story: "The station's early-warning system detects its first meteor storm.",
      environment: {
        tint: "#0b1a36",
        planetColor: "rgba(68, 178, 255, 0.45)",
        asteroidBelt: true
      },
      modules: ["core"],
      requiredModules: ["core"],
      stationMaxHealth: 100,
      startingMaterials: 160,
      unlockedBarriers: ["basic"],
      repairsPerWave: 1,
      tutorialHint: "Tutorial: Move cursor around the station, press R to rotate, click to place Basic Barriers over orange warning lanes, then press SPACE to launch Wave 1.",
      objectives: [
        "Protect the central station module",
        "Survive 2 meteor waves",
        "Maintain at least 50% station health"
      ],
      starThresholds: {
        minHealth: 50,
        twoStarHealth: 75,
        threeStarHealth: 90,
        threeStarMaterialRatio: 0.15
      },
      waves: [
        {
          materialBonus: 40,
          entries: [
            { type: "small", angle: -Math.PI * 0.5, delay: 0.3 },
            { type: "small", angle: -Math.PI * 0.35, delay: 1.4 },
            { type: "small", angle: Math.PI * 0.5, delay: 2.5 },
            { type: "small", angle: 0, delay: 3.6 }
          ]
        },
        {
          materialBonus: 0,
          entries: [
            { type: "small", angle: -Math.PI * 0.75, delay: 0.3 },
            { type: "small", angle: -Math.PI * 0.25, delay: 1.1 },
            { type: "small", angle: Math.PI * 0.75, delay: 2.0 },
            { type: "small", angle: Math.PI * 0.25, delay: 2.9 },
            { type: "small", angle: 0, delay: 3.8 },
            { type: "small", angle: Math.PI, delay: 4.5 }
          ]
        }
      ]
    }
  ];

  function getLevelById(id) {
    return LEVELS.find((lvl) => lvl.id === Number(id)) || null;
  }

  window.ME.LEVELS = LEVELS;
  window.ME.getLevelById = getLevelById;
})();
