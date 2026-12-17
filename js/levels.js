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
    },
    {
      id: 3,
      name: "The Heavy Storm",
      difficulty: "Medium",
      description: "Dense asteroid field with tight build space and high-impact Heavy Meteors.",
      story: "A heavy meteor storm is approaching the station.",
      environment: {
        tint: "#111c3a",
        planetColor: "rgba(255, 130, 82, 0.38)",
        asteroidBelt: true
      },
      modules: ["core", "reactor", "power"],
      requiredModules: ["core", "reactor"],
      stationMaxHealth: 120,
      startingMaterials: 195,
      unlockedBarriers: ["basic", "reinforced", "energy"],
      repairsPerWave: 2,
      zoneConfig: {
        minBuildRadius: 115,
        maxBuildRadius: 290
      },
      tutorialHint: "Energy Barriers [3] absorb heavy impact wear. Watch thick orange warning rings for Heavy Meteors and use Repair [F] between waves!",
      objectives: [
        "Protect the Fusion Reactor & Central Hub",
        "Survive 4 heavy meteor waves",
        "Maintain at least 50% station health"
      ],
      starThresholds: {
        minHealth: 50,
        twoStarHealth: 72,
        threeStarHealth: 86,
        threeStarMaterialRatio: 0.12
      },
      waves: [
        {
          materialBonus: 50,
          entries: [
            { type: "heavy", angle: Math.PI, delay: 0.4, targetModule: "reactor" },
            { type: "small", angle: -Math.PI * 0.5, delay: 1.5 },
            { type: "medium", angle: 0.2, delay: 2.4, targetModule: "power" },
            { type: "small", angle: Math.PI * 0.75, delay: 3.4 }
          ]
        },
        {
          materialBonus: 55,
          entries: [
            { type: "heavy", angle: -Math.PI * 0.85, delay: 0.4, targetModule: "reactor" },
            { type: "medium", angle: Math.PI * 0.85, delay: 1.3, targetModule: "reactor" },
            { type: "small", angle: 0, delay: 2.2, speedScale: 1.15 },
            { type: "medium", angle: -Math.PI * 0.25, delay: 3.0 },
            { type: "small", angle: Math.PI * 0.35, delay: 3.9, speedScale: 1.15 }
          ]
        },
        {
          materialBonus: 55,
          entries: [
            { type: "heavy", angle: Math.PI * 0.95, delay: 0.3, targetModule: "reactor" },
            { type: "heavy", angle: -0.1, delay: 1.6, targetModule: "power" },
            { type: "medium", angle: -Math.PI * 0.5, delay: 2.6 },
            { type: "small", angle: Math.PI * 0.5, delay: 3.3, speedScale: 1.2 },
            { type: "small", angle: -Math.PI * 0.7, delay: 4.1, speedScale: 1.2 }
          ]
        },
        {
          materialBonus: 0,
          entries: [
            { type: "heavy", angle: Math.PI, delay: 0.3, targetModule: "reactor" },
            { type: "medium", angle: -Math.PI * 0.75, delay: 1.2, targetModule: "reactor" },
            { type: "heavy", angle: 0.15, delay: 2.2 },
            { type: "medium", angle: Math.PI * 0.5, delay: 3.1 },
            { type: "small", angle: -Math.PI * 0.35, delay: 3.8, speedScale: 1.2 },
            { type: "small", angle: Math.PI * 0.8, delay: 4.5, speedScale: 1.2 }
          ]
        }
      ]
    },
    {
      id: 4,
      name: "Fragmentation Zone",
      difficulty: "Medium-Hard",
      description: "Unstable cluster meteors fracture mid-approach into spreading fragment volleys.",
      story: "Incoming meteors are breaking apart before reaching the station.",
      environment: {
        tint: "#131838",
        planetColor: "rgba(180, 120, 255, 0.36)",
        asteroidBelt: true
      },
      modules: ["core", "comms", "power"],
      requiredModules: ["core", "comms", "power"],
      stationMaxHealth: 125,
      startingMaterials: 210,
      unlockedBarriers: ["basic", "reinforced", "energy", "reflective"],
      repairsPerWave: 1,
      zoneConfig: {
        minBuildRadius: 115,
        maxBuildRadius: 315
      },
      tutorialHint: "Cluster Meteors split into 3 fragments! Place Reflective Barriers [4] angled to deflect fragments away from Power & Comms.",
      objectives: [
        "Protect Comms Array & Power Grid",
        "Stop meteor fragments over 4 waves",
        "Maintain at least 40% station health"
      ],
      starThresholds: {
        minHealth: 40,
        twoStarHealth: 68,
        threeStarHealth: 84,
        threeStarMaterialRatio: 0.12
      },
      waves: [
        {
          materialBonus: 45,
          entries: [
            { type: "cluster", angle: -Math.PI * 0.5, delay: 0.4, targetModule: "comms", midAirSplitRadius: 270 },
            { type: "small", angle: 0.15, delay: 1.5, targetModule: "power" },
            { type: "medium", angle: Math.PI * 0.8, delay: 2.6 }
          ]
        },
        {
          materialBonus: 50,
          entries: [
            { type: "cluster", angle: 0, delay: 0.3, targetModule: "power", midAirSplitRadius: 275 },
            { type: "cluster", angle: -Math.PI * 0.65, delay: 1.6, targetModule: "comms", midAirSplitRadius: 270 },
            { type: "medium", angle: Math.PI * 0.45, delay: 2.8 },
            { type: "small", angle: Math.PI, delay: 3.7 }
          ]
        },
        {
          materialBonus: 50,
          entries: [
            { type: "cluster", angle: -Math.PI * 0.4, delay: 0.3, targetModule: "comms", midAirSplitRadius: 280 },
            { type: "heavy", angle: Math.PI * 0.9, delay: 1.4 },
            { type: "cluster", angle: 0.2, delay: 2.3, targetModule: "power", midAirSplitRadius: 275 },
            { type: "small", angle: -Math.PI * 0.85, delay: 3.4, speedScale: 1.15 },
            { type: "medium", angle: Math.PI * 0.6, delay: 4.1 }
          ]
        },
        {
          materialBonus: 0,
          entries: [
            { type: "cluster", angle: -Math.PI * 0.5, delay: 0.3, targetModule: "comms", midAirSplitRadius: 285 },
            { type: "cluster", angle: 0, delay: 1.1, targetModule: "power", midAirSplitRadius: 285 },
            { type: "heavy", angle: Math.PI, delay: 2.2 },
            { type: "cluster", angle: Math.PI * 0.5, delay: 3.0, midAirSplitRadius: 265 },
            { type: "medium", angle: -Math.PI * 0.25, delay: 4.0 },
            { type: "small", angle: Math.PI * 0.75, delay: 4.8 }
          ]
        }
      ]
    },
    {
      id: 5,
      name: "Solar Chaos",
      difficulty: "Hard",
      description: "Solar gravity anomalies curve meteor trajectories and destabilize shields in a scorched sector.",
      story: "Solar disturbances are disrupting meteor trajectories and damaging the station's defensive systems.",
      environment: {
        tint: "#1b142c",
        planetColor: "rgba(255, 110, 40, 0.45)",
        solarFlare: true
      },
      modules: ["core", "reactor", "navigation"],
      requiredModules: ["core", "reactor", "navigation"],
      stationMaxHealth: 130,
      startingMaterials: 220,
      unlockedBarriers: ["basic", "reinforced", "energy", "reflective", "repairable"],
      repairsPerWave: 2,
      zoneConfig: {
        minBuildRadius: 118,
        maxBuildRadius: 315,
        restrictedSectors: [{ startAngle: 0.15, endAngle: 0.75 }]
      },
      gravityField: {
        x: 920,
        y: 230,
        strength: 540000,
        active: true,
        pulsing: true
      },
      solarInstabilityInterval: 4.5,
      tutorialHint: "Solar Anomaly bends trajectories! Red sector is restricted. Repairable Barriers [5] keep repair costs low between 5 intense waves.",
      objectives: [
        "Protect Fusion Reactor & Navigation",
        "Counter Burning Meteors & Solar Gravity",
        "Survive 5 waves at >= 35% health"
      ],
      starThresholds: {
        minHealth: 35,
        twoStarHealth: 62,
        threeStarHealth: 80,
        threeStarMaterialRatio: 0.1
      },
      waves: [
        {
          materialBonus: 45,
          entries: [
            { type: "burning", angle: -Math.PI * 0.2, delay: 0.3, targetModule: "navigation" },
            { type: "medium", angle: Math.PI, delay: 1.3, targetModule: "reactor" },
            { type: "small", angle: Math.PI * 0.5, delay: 2.2, speedScale: 1.2 },
            { type: "burning", angle: -Math.PI * 0.6, delay: 3.2 }
          ]
        },
        {
          materialBonus: 50,
          entries: [
            { type: "burning", angle: -Math.PI * 0.15, delay: 0.3 },
            { type: "cluster", angle: Math.PI * 0.9, delay: 1.3, targetModule: "reactor", midAirSplitRadius: 270 },
            { type: "burning", angle: Math.PI * 0.55, delay: 2.4, targetModule: "navigation" },
            { type: "medium", angle: -Math.PI * 0.5, delay: 3.3 },
            { type: "small", angle: Math.PI * 0.2, delay: 4.1, speedScale: 1.2 }
          ]
        },
        {
          materialBonus: 50,
          entries: [
            { type: "heavy", angle: Math.PI, delay: 0.3, targetModule: "reactor" },
            { type: "burning", angle: -Math.PI * 0.3, delay: 1.2 },
            { type: "burning", angle: Math.PI * 0.5, delay: 2.1, targetModule: "navigation" },
            { type: "cluster", angle: -Math.PI * 0.8, delay: 3.1, midAirSplitRadius: 275 },
            { type: "medium", angle: 0, delay: 4.0 }
          ]
        },
        {
          materialBonus: 55,
          entries: [
            { type: "burning", angle: -Math.PI * 0.1, delay: 0.3 },
            { type: "heavy", angle: Math.PI * 0.9, delay: 1.1, targetModule: "reactor" },
            { type: "burning", angle: Math.PI * 0.5, delay: 2.0, targetModule: "navigation" },
            { type: "burning", angle: -Math.PI * 0.55, delay: 2.9 },
            { type: "cluster", angle: Math.PI * 0.15, delay: 3.8, midAirSplitRadius: 275 },
            { type: "small", angle: Math.PI * 0.75, delay: 4.6, speedScale: 1.25 }
          ]
        },
        {
          materialBonus: 0,
          entries: [
            { type: "heavy", angle: Math.PI, delay: 0.3, targetModule: "reactor" },
            { type: "burning", angle: Math.PI * 0.5, delay: 1.0, targetModule: "navigation" },
            { type: "cluster", angle: -Math.PI * 0.3, delay: 1.9, midAirSplitRadius: 280 },
            { type: "burning", angle: -Math.PI * 0.8, delay: 2.8, targetModule: "reactor" },
            { type: "burning", angle: 0, delay: 3.7 },
            { type: "heavy", angle: Math.PI * 0.65, delay: 4.6, targetModule: "navigation" }
          ]
        }
      ]
    },
    {
      id: 6,
      name: "The Final Apocalypse",
      difficulty: "Expert",
      description: "Defend all three critical station systems against armored storms and the Apocalypse Core boss.",
      story: "The largest meteor storm ever detected is approaching. The station's survival depends entirely on your engineering skills.",
      environment: {
        tint: "#210e24",
        planetColor: "rgba(255, 59, 78, 0.45)",
        solarFlare: true,
        asteroidBelt: true
      },
      modules: ["core", "reactor", "navigation", "lifesupport"],
      requiredModules: ["core", "reactor", "navigation", "lifesupport"],
      stationMaxHealth: 145,
      startingMaterials: 235,
      unlockedBarriers: ["basic", "reinforced", "energy", "reflective", "repairable"],
      repairsPerWave: 2,
      zoneConfig: {
        minBuildRadius: 122,
        maxBuildRadius: 315,
        restrictedSectors: [
          { startAngle: 1.95, endAngle: 2.45 },
          { startAngle: 4.85, endAngle: 5.3 }
        ]
      },
      gravityField: {
        x: 340,
        y: 195,
        strength: 480000,
        active: true,
        pulsing: true
      },
      solarInstabilityInterval: 5.5,
      tutorialHint: "FINAL STAND: Armored Meteors resist Basic shields—use Reinforced [2] & Reflective [4]. Wave 6 brings the Apocalypse Core boss!",
      objectives: [
        "Protect Reactor, Navigation & Life Support",
        "Defeat the final Armored Apocalypse Boss",
        "Survive 6 waves at >= 30% health"
      ],
      starThresholds: {
        minHealth: 30,
        twoStarHealth: 58,
        threeStarHealth: 78,
        threeStarMaterialRatio: 0.08
      },
      waves: [
        {
          materialBonus: 50,
          entries: [
            { type: "armored", angle: Math.PI, delay: 0.4, targetModule: "reactor" },
            { type: "small", angle: 0.25, delay: 1.4, targetModule: "lifesupport" },
            { type: "burning", angle: Math.PI * 0.5, delay: 2.3, targetModule: "navigation" },
            { type: "medium", angle: -Math.PI * 0.5, delay: 3.3 }
          ]
        },
        {
          materialBonus: 55,
          entries: [
            { type: "armored", angle: 0.35, delay: 0.3, targetModule: "lifesupport" },
            { type: "cluster", angle: Math.PI * 0.9, delay: 1.3, targetModule: "reactor", midAirSplitRadius: 275 },
            { type: "burning", angle: Math.PI * 0.45, delay: 2.4, targetModule: "navigation" },
            { type: "medium", angle: -Math.PI * 0.3, delay: 3.3 },
            { type: "small", angle: -Math.PI * 0.7, delay: 4.1, speedScale: 1.2 }
          ]
        },
        {
          materialBonus: 55,
          entries: [
            { type: "heavy", angle: Math.PI, delay: 0.3, targetModule: "reactor" },
            { type: "armored", angle: Math.PI * 0.5, delay: 1.2, targetModule: "navigation" },
            { type: "burning", angle: 0.1, delay: 2.2, targetModule: "lifesupport" },
            { type: "cluster", angle: -Math.PI * 0.4, delay: 3.1, midAirSplitRadius: 280 },
            { type: "medium", angle: -Math.PI * 0.85, delay: 4.0 }
          ]
        },
        {
          materialBonus: 60,
          entries: [
            { type: "armored", angle: -Math.PI * 0.9, delay: 0.3, targetModule: "reactor" },
            { type: "heavy", angle: 0.25, delay: 1.1, targetModule: "lifesupport" },
            { type: "burning", angle: Math.PI * 0.5, delay: 2.0, targetModule: "navigation" },
            { type: "cluster", angle: -Math.PI * 0.2, delay: 2.9, midAirSplitRadius: 280 },
            { type: "armored", angle: Math.PI * 0.8, delay: 3.9 },
            { type: "small", angle: -Math.PI * 0.5, delay: 4.7, speedScale: 1.25 }
          ]
        },
        {
          materialBonus: 70,
          entries: [
            { type: "heavy", angle: Math.PI, delay: 0.3, targetModule: "reactor" },
            { type: "armored", angle: 0.3, delay: 1.0, targetModule: "lifesupport" },
            { type: "cluster", angle: Math.PI * 0.5, delay: 1.8, targetModule: "navigation", midAirSplitRadius: 275 },
            { type: "burning", angle: -Math.PI * 0.25, delay: 2.7 },
            { type: "armored", angle: -Math.PI * 0.75, delay: 3.6, targetModule: "reactor" },
            { type: "burning", angle: Math.PI * 0.35, delay: 4.5, targetModule: "lifesupport" }
          ]
        },
        {
          materialBonus: 0,
          entries: [
            { type: "boss", angle: -Math.PI * 0.82, delay: 0.5, targetModule: "core" },
            { type: "burning", angle: 0.3, delay: 2.0, targetModule: "lifesupport" },
            { type: "armored", angle: Math.PI * 0.52, delay: 3.4, targetModule: "navigation" },
            { type: "cluster", angle: -Math.PI * 0.15, delay: 4.8, midAirSplitRadius: 275 },
            { type: "burning", angle: Math.PI, delay: 6.2, targetModule: "reactor" }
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
