"use strict";

const assert = require("assert");

global.window = {
  ME: {},
  addEventListener: () => {}
};

require("../js/station.js");
require("../js/meteor.js");

const { SpaceStation, MeteorManager } = global.window.ME;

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

console.log("All SpaceStation and MeteorManager tests passed.");
