"use strict";

const assert = require("assert");

global.window = {
  ME: {},
  addEventListener: () => {}
};

require("../js/station.js");
require("../js/meteor.js");
require("../js/barrier.js");
require("../js/physics.js");

const { SpaceStation, MeteorManager, Meteor, BarrierManager, PhysicsSystem } = global.window.ME;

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

console.log("All Phase 08 resource and repair tests passed.");
