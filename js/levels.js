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
    },
    {
      id: 2,
      name: "Multiple Impacts",
      difficulty: "Easy-Medium",
      description: "Exposed Communication and Power modules face multi-angle small and medium meteors.",
      story: "Meteors are approaching from multiple directions.",
      environment: {
        tint: "#0c1f3d",
        planetColor: "rgba(96, 195, 255, 0.45)",
        asteroidBelt: true
      },
      modules: ["core", "comms", "power"],
      requiredModules: ["core", "comms"],
      stationMaxHealth: 115,
      startingMaterials: 175,
      unlockedBarriers: ["basic", "reinforced"],
      repairsPerWave: 2,
      tutorialHint: "Reinforced Barriers [2] withstand Medium Meteors. Shield the top Comms Array and east Power Grid!",
      objectives: [
        "Protect the central station & Comms Array",
        "Survive 3 meteor waves",
        "Maintain at least 60% station health"
      ],
      starThresholds: {
        minHealth: 60,
        twoStarHealth: 78,
        threeStarHealth: 90,
        threeStarMaterialRatio: 0.14
      },
      waves: [
        {
          materialBonus: 45,
          entries: [
            { type: "small", angle: -Math.PI * 0.5, delay: 0.3, targetModule: "comms" },
            { type: "medium", angle: 0.1, delay: 1.3, targetModule: "power" },
            { type: "small", angle: Math.PI * 0.85, delay: 2.3 },
            { type: "small", angle: -Math.PI * 0.7, delay: 3.2, targetModule: "comms" }
          ]
        },
        {
          materialBonus: 45,
          entries: [
            { type: "medium", angle: -Math.PI * 0.45, delay: 0.3, targetModule: "comms" },
            { type: "small", angle: Math.PI * 0.15, delay: 1.0, targetModule: "power" },
            { type: "medium", angle: Math.PI * 0.9, delay: 2.0 },
            { type: "small", angle: -Math.PI * 0.15, delay: 2.9, targetModule: "power" },
            { type: "small", angle: Math.PI * 0.5, delay: 3.8 }
          ]
        },
        {
          materialBonus: 0,
          entries: [
            { type: "medium", angle: -Math.PI * 0.6, delay: 0.3, targetModule: "comms" },
            { type: "medium", angle: 0, delay: 1.2, targetModule: "power" },
            { type: "small", angle: Math.PI * 0.6, delay: 2.0 },
            { type: "medium", angle: -Math.PI * 0.3, delay: 2.9, targetModule: "comms" },
            { type: "small", angle: Math.PI, delay: 3.8 },
            { type: "small", angle: Math.PI * 0.25, delay: 4.5, targetModule: "power" }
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
