"use strict";

const assert = require("assert");

global.window = {
  ME: {},
  addEventListener: () => {}
};

require("../js/storage.js");
require("../js/audio.js");
require("../js/particles.js");
require("../js/station.js");
require("../js/meteor.js");
require("../js/barrier.js");
require("../js/physics.js");
require("../js/player.js");
require("../js/levels.js");
require("../js/game.js");

const { StorageManager, AudioManager, ParticleSystem, SpaceStation, MeteorManager, Meteor, BarrierManager, PhysicsSystem, GameEngine, SCENE } = global.window.ME;

// Test SpaceStation initialization and damage tracking
const station = new SpaceStation(640, 360, ["core", "comms", "reactor"], 100, ["core", "comms"]);
assert.strictEqual(station.getHealthPercent(), 100);
assert.strictEqual(station.isOperational(), true);
assert.strictEqual(station.modules.length, 3);
assert.strictEqual(station.intersectsStructure(640, 360, 10), true);
assert.strictEqual(station.intersectsStructure(920, 360, 10), false);

const comms = station.modules.find((m) => m.id === "comms");
assert.ok(comms);
station.applyDamage(30, comms);
assert.strictEqual(station.getHealthPercent(), 70);
assert.strictEqual(station.isOperational(), true);

// Destroying a required module makes station non-operational
station.applyDamage(80, comms);
assert.strictEqual(comms.destroyed, true);
assert.strictEqual(station.isOperational(), false);

// Test MeteorManager spawning outside station and advancing toward target
const mm = new MeteorManager(1280, 720);
mm.prepareWave({
  entries: [
    { type: "small", angle: 0, delay: 0 },
    { type: "heavy", angle: Math.PI, delay: 0.5 }
  ]
}, station);
assert.strictEqual(mm.previewLanes.length, 2);
mm.update(0.1);
assert.strictEqual(mm.meteors.length, 1);
assert.strictEqual(station.intersectsStructure(mm.meteors[0].x, mm.meteors[0].y, 0), false);
const prevX = mm.meteors[0].x;
mm.update(0.5);
assert.ok(mm.meteors[0].x < prevX);
assert.strictEqual(mm.meteors.length, 2);

// Test BarrierManager placement restrictions and material deduction
const bm = new BarrierManager();
const invalidInside = bm.placeBarrier(640, 360, 0, "basic", station, 100, 1);
assert.strictEqual(invalidInside.placed, false);
const validPlace = bm.placeBarrier(640, 180, 0, "basic", station, 100, 1);
assert.strictEqual(validPlace.placed, true);
assert.strictEqual(validPlace.cost, 20);
assert.strictEqual(bm.barriers.length, 1);
const found = bm.findBarrierAt(640, 180, 20);
assert.strictEqual(found, validPlace.barrier);
assert.strictEqual(bm.removeBarrier(found), true);
assert.strictEqual(bm.barriers.length, 0);

// Test PhysicsSystem collision & reflective deflection
const physics = new PhysicsSystem();
const reflPlace = bm.placeBarrier(640, 200, 0, "reflective", station, 100, 1);
assert.strictEqual(reflPlace.placed, true);
const incoming = new Meteor({ type: "small", x: 640, y: 189, vx: 0, vy: 150 });
let deflected = false;
physics.resolveCollisions([incoming], bm, station, {
  onMeteorDeflected: () => { deflected = true; },
  onMeteorDestroyed: () => { deflected = true; }
});
assert.strictEqual(deflected, true);
assert.ok(reflPlace.barrier.durability < reflPlace.barrier.maxDurability);

// Test basic barrier blocking small meteor
const basicPlace = bm.placeBarrier(820, 360, Math.PI / 2, "basic", station, 100, 1);
assert.strictEqual(basicPlace.placed, true);
const smallMeteor = new Meteor({ type: "small", x: 830, y: 360, vx: -150, vy: 0 });
let destroyed = false;
physics.resolveCollisions([smallMeteor], bm, station, {
  onMeteorDestroyed: () => { destroyed = true; }
});
assert.strictEqual(destroyed, true);
assert.strictEqual(smallMeteor.dead, true);

// Test repair mechanics and repair caps
const dmgBarrier = basicPlace.barrier;
dmgBarrier.durability = dmgBarrier.maxDurability * 0.5;
const repairCost = bm.getRepairCost(dmgBarrier);
assert.ok(repairCost >= 5);
const repairFailCap = bm.repairBarrier(dmgBarrier, 100, 0);
assert.strictEqual(repairFailCap.repaired, false);
const repairFailMats = bm.repairBarrier(dmgBarrier, 1, 2);
assert.strictEqual(repairFailMats.repaired, false);
const repairOk = bm.repairBarrier(dmgBarrier, 100, 2);
assert.strictEqual(repairOk.repaired, true);
assert.strictEqual(dmgBarrier.durability, dmgBarrier.maxDurability);

// Test GameEngine star rating evaluation
const mockCanvas = {
  width: 1280,
  height: 720,
  getContext: () => ({}),
  addEventListener: () => {},
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }),
  parentElement: { getBoundingClientRect: () => ({ width: 1280, height: 720 }) }
};
const engine = new GameEngine(mockCanvas, null);
const mockLevel = {
  starThresholds: { minHealth: 50, twoStarHealth: 75, threeStarHealth: 90, threeStarMaterialRatio: 0.2 }
};
engine.station.health = 95;
assert.strictEqual(engine.evaluateStars(mockLevel, engine.station, 30, 100), 3);
engine.station.health = 80;
assert.strictEqual(engine.evaluateStars(mockLevel, engine.station, 10, 100), 2);
engine.station.health = 55;
assert.strictEqual(engine.evaluateStars(mockLevel, engine.station, 10, 100), 1);
engine.station.health = 40;
assert.strictEqual(engine.evaluateStars(mockLevel, engine.station, 10, 100), 0);

// Test Level 1 initialization and wave simulation
assert.strictEqual(engine.startCampaignLevel(1), true);
assert.strictEqual(engine.scene, SCENE.BUILD);
assert.strictEqual(engine.player.materials, 160);
assert.strictEqual(engine.currentLevel.waves.length, 2);

// Place barriers and run Wave 1 to completion
engine.tryPlaceBarrier(640, 220, 0, "basic");
engine.startNextWave();
assert.strictEqual(engine.scene, SCENE.WAVE);
for (let i = 0; i < 600 && engine.scene === SCENE.WAVE; i += 1) {
  engine.update(0.03);
}
assert.strictEqual(engine.scene, SCENE.BUILD);
assert.strictEqual(engine.currentWaveNumber, 2);

// Test Level 2 multiple modules and reinforced barriers
assert.strictEqual(engine.startCampaignLevel(2), true);
assert.strictEqual(engine.station.modules.length, 3);
assert.ok(engine.player.unlockedTypes.includes("reinforced"));
assert.strictEqual(engine.currentLevel.waves.length, 3);
const reinfPlace = engine.tryPlaceBarrier(640, 210, 0, "reinforced");
assert.strictEqual(reinfPlace, true);

// Test Level 3 heavy storm, energy barriers, and tighter build perimeter
assert.strictEqual(engine.startCampaignLevel(3), true);
assert.ok(engine.player.unlockedTypes.includes("energy"));
assert.strictEqual(engine.currentLevel.waves.length, 4);
assert.strictEqual(engine.barrierManager.maxBuildRadius, 290);
// Outside 290 radius should fail in Level 3
assert.strictEqual(engine.tryPlaceBarrier(640, 40, 0, "energy"), false);
// Inside allowed zone should succeed
assert.strictEqual(engine.tryPlaceBarrier(450, 360, Math.PI / 2, "energy"), true);

// Test Level 4 cluster meteor mid-air fragmentation & reflective barriers
assert.strictEqual(engine.startCampaignLevel(4), true);
assert.ok(engine.player.unlockedTypes.includes("reflective"));
assert.strictEqual(engine.currentLevel.waves.length, 4);
assert.strictEqual(engine.repairsRemaining, 1);

const clusterTestMM = new MeteorManager(1280, 720);
clusterTestMM.prepareWave({
  entries: [{ type: "cluster", angle: 0, delay: 0, midAirSplitRadius: 300 }]
}, station);
for (let i = 0; i < 160; i += 1) {
  clusterTestMM.update(0.03);
}
assert.ok(clusterTestMM.meteors.length >= 2, "Cluster meteor should split into multiple fragments");

// Test Level 5 Solar Chaos: restricted sector, repairable barrier, and gravity field
assert.strictEqual(engine.startCampaignLevel(5), true);
assert.ok(engine.player.unlockedTypes.includes("repairable"));
assert.strictEqual(engine.currentLevel.waves.length, 5);
assert.ok(engine.gravityField && engine.gravityField.active);
// Point inside restricted sector (angle ~0.45 rad from center (640, 360), dist 200)
const rx = 640 + Math.cos(0.45) * 200;
const ry = 360 + Math.sin(0.45) * 200;
assert.strictEqual(engine.tryPlaceBarrier(rx, ry, 0, "repairable"), false);
// Point outside restricted sector should succeed
assert.strictEqual(engine.tryPlaceBarrier(640, 160, 0, "repairable"), true);

// Test Level 6 Final Apocalypse, 3 critical sub-modules, armored meteors, and final boss
assert.strictEqual(engine.startCampaignLevel(6), true);
assert.strictEqual(engine.currentLevel.waves.length, 6);
assert.strictEqual(engine.station.modules.length, 4);
const critIds = engine.station.getCriticalModulesStatus().map((m) => m.id).sort();
assert.deepStrictEqual(critIds, ["core", "lifesupport", "navigation", "reactor"]);
const finalWave = engine.currentLevel.waves[5];
assert.ok(finalWave.entries.some((e) => e.type === "boss"));

// Verify reflective barrier deflects the Apocalypse Core boss and chips its HP
const boss = new Meteor({ type: "boss", x: 640, y: 180, vx: 0, vy: 58 });
const bossTrap = new BarrierManager();
const trapPlace = bossTrap.placeBarrier(640, 220, 0.3, "reflective", engine.station, 100, 6);
assert.strictEqual(trapPlace.placed, true);
const bossPhysics = new PhysicsSystem();
boss.y = 205;
bossPhysics.resolveCollisions([boss], bossTrap, engine.station, {});
assert.ok(boss.hp < boss.maxHp);
assert.ok(boss.deflectedCount >= 1 || boss.vy < 0);

// Test StorageManager progression, corruption resilience, replay best-score preservation, and reset
const memMap = new Map();
const mockStorage = {
  getItem: (k) => (memMap.has(k) ? memMap.get(k) : null),
  setItem: (k, v) => memMap.set(k, String(v))
};
mockStorage.setItem("meteor_engineer_save_v1", "{corrupt_json");
const smCorrupt = new StorageManager(mockStorage);
assert.strictEqual(smCorrupt.data.unlockedLevel, 1);

smCorrupt.recordLevelResult(1, 1200, 2);
assert.strictEqual(smCorrupt.isLevelUnlocked(2), true);
assert.strictEqual(smCorrupt.isLevelUnlocked(3), false);

// Replaying Level 1 with lower score keeps higher bestScore & stars and does not skip unlock
smCorrupt.recordLevelResult(1, 800, 1);
assert.strictEqual(smCorrupt.getLevelProgress(1).bestScore, 1200);
assert.strictEqual(smCorrupt.getLevelProgress(1).stars, 2);
assert.strictEqual(smCorrupt.data.unlockedLevel, 2);

const smReloaded = new StorageManager(mockStorage);
assert.strictEqual(smReloaded.data.unlockedLevel, 2);
assert.strictEqual(smReloaded.data.totalScore, 1200);

smReloaded.resetProgress();
assert.strictEqual(smReloaded.data.unlockedLevel, 1);
assert.strictEqual(smReloaded.data.totalScore, 0);

// Test AudioManager graceful fallback and ParticleSystem lifecycle
const audio = new AudioManager(smReloaded);
audio.unlock();
audio.playPlace();
audio.playImpact();
audio.playVictory();

const ps = new ParticleSystem();
ps.emitBurst(640, 360, "#38f2ff", 10);
ps.emitRing(640, 360, 40, "#38f2ff");
ps.emitText(640, 360, "+100", "#ffd15c");
assert.strictEqual(ps.particles.length, 10);
ps.update(0.2);
assert.ok(ps.rings[0].radius > 6);
ps.update(1.0);
assert.strictEqual(ps.particles.length, 0);

// Test PlayerController rotation and touch/primary placement flow
engine.startCampaignLevel(1);
const startAngle = engine.player.preview.angle;
engine.player.rotatePreview(Math.PI / 6);
assert.ok(Math.abs(engine.player.preview.angle - (startAngle + Math.PI / 6)) < 0.001);
const matsBefore = engine.player.materials;
engine.player.handlePrimaryAction(640, 210);
assert.strictEqual(engine.player.materials, matsBefore - 20);
// Right-click / cancel removes newly placed barrier and refunds materials during BUILD
engine.player.handleCancelOrRemove(640, 210);
assert.strictEqual(engine.player.materials, matsBefore);

// Phase 19 comprehensive checks: pause blocks updates & input, all 6 levels valid, victory/defeat states terminal
for (let lvl = 1; lvl <= 6; lvl += 1) {
  assert.strictEqual(engine.startCampaignLevel(lvl), true);
  assert.strictEqual(engine.currentLevel.id, lvl);
  assert.ok(engine.currentLevel.waves.length >= 2);
  assert.ok(engine.station.modules.length >= 1);
}

// Verify pause freezes missionTime and blocks barrier placement
engine.startCampaignLevel(1);
engine.startNextWave();
const timeBeforePause = engine.missionTime;
engine.togglePause();
assert.strictEqual(engine.scene, SCENE.PAUSED);
engine.update(0.5);
assert.strictEqual(engine.missionTime, timeBeforePause);
assert.strictEqual(engine.tryPlaceBarrier(640, 210, 0, "basic"), false);
engine.togglePause();
assert.strictEqual(engine.scene, SCENE.WAVE);

// Verify game stops on defeat and does not keep transitioning
engine.station.applyDamage(500);
engine.handleStationHit(new Meteor({ type: "heavy", x: 640, y: 360, vx: 0, vy: 0 }), null, 500);
assert.strictEqual(engine.scene, SCENE.DEFEAT);
engine.finishMission(true);
assert.strictEqual(engine.scene, SCENE.DEFEAT);

console.log("All Phase 19 comprehensive verification tests passed.");
