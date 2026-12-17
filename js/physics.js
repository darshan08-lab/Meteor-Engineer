(function () {
  "use strict";

  window.ME = window.ME || {};

  function closestPointOnSegment(px, py, ax, ay, bx, by) {
    const vx = bx - ax;
    const vy = by - ay;
    const lenSq = vx * vx + vy * vy || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq));
    return {
      x: ax + t * vx,
      y: ay + t * vy,
      t
    };
  }

  class PhysicsSystem {
    resolveCollisions(meteors, barrierManager, station, callbacks = {}) {
      const barriers = barrierManager ? barrierManager.barriers : [];
      const newlySpawned = [];

      for (const meteor of meteors) {
        if (meteor.dead) continue;

        // 1. Check Meteor vs Barriers
        if (meteor.hitCooldown <= 0) {
          for (const barrier of barriers) {
            if (barrier.isDestroyed()) continue;
            const { ax, ay, bx, by } = barrier.getEndpoints();
            const cp = closestPointOnSegment(meteor.x, meteor.y, ax, ay, bx, by);
            const dx = meteor.x - cp.x;
            const dy = meteor.y - cp.y;
            const dist = Math.hypot(dx, dy);
            const hitDist = meteor.radius + barrier.thickness * 0.5;

            if (dist <= hitDist) {
              const spawned = this.handleMeteorBarrierImpact(
                meteor,
                barrier,
                cp,
                dx,
                dy,
                dist,
                hitDist,
                callbacks
              );
              if (spawned.length > 0) {
                newlySpawned.push(...spawned);
              }
              break;
            }
          }
        }

        if (meteor.dead) continue;

        // 2. Check Meteor vs Station Modules
        if (station) {
          const hitMod = station.findHitModule(meteor.x, meteor.y, meteor.radius * 0.85);
          if (hitMod) {
            const totalDamage = meteor.damage + (meteor.burnDamage || 0);
            station.applyDamage(totalDamage, hitMod);
            meteor.dead = true;
            if (callbacks.onStationHit) {
              callbacks.onStationHit(meteor, hitMod, totalDamage);
            }
          }
        }
      }

      return newlySpawned;
    }

    handleMeteorBarrierImpact(meteor, barrier, cp, dx, dy, dist, hitDist, callbacks) {
      const spawnedFragments = [];
      let nx = dist > 0.0001 ? dx / dist : -Math.sin(barrier.angle);
      let ny = dist > 0.0001 ? dy / dist : Math.cos(barrier.angle);

      // Ensure normal faces incoming meteor velocity
      if (nx * meteor.vx + ny * meteor.vy > 0) {
        nx = -nx;
        ny = -ny;
      }

      const burnBonus = meteor.burnDamage ? meteor.burnDamage * 0.65 : 0;
      const instabilityMult = barrier.unstableTimer > 0 ? 1.35 : 1;
      const absorbMult = 1 - (barrier.energyAbsorb || 0);
      const barrierWear = (meteor.damage * 1.45 + burnBonus) * absorbMult * instabilityMult;

      // Reflective barrier deflects meteor vector away
      if (barrier.reflective) {
        const dot = meteor.vx * nx + meteor.vy * ny;
        meteor.vx = (meteor.vx - 2 * dot * nx) * 1.04;
        meteor.vy = (meteor.vy - 2 * dot * ny) * 1.04;
        meteor.x = cp.x + nx * (hitDist + 3);
        meteor.y = cp.y + ny * (hitDist + 3);
        meteor.hitCooldown = 0.14;
        meteor.deflectedCount += 1;

        const reflectWear = Math.max(8, barrierWear * 0.55);
        barrier.durability = Math.max(0, barrier.durability - reflectWear);
        barrier.hitFlash = 0.25;

        // Reflective impact also chips armored/boss meteors
        const chipDamage = meteor.isBoss ? 55 : 22;
        meteor.hp = Math.max(0, meteor.hp - chipDamage);
        if (meteor.hp <= 0) {
          meteor.dead = true;
          if (callbacks.onMeteorDestroyed) callbacks.onMeteorDestroyed(meteor, barrier);
        } else if (callbacks.onMeteorDeflected) {
          callbacks.onMeteorDeflected(meteor, barrier);
        }

        if (barrier.isDestroyed() && callbacks.onBarrierDestroyed) {
          callbacks.onBarrierDestroyed(barrier);
        }
        return spawnedFragments;
      }

      // Standard / Reinforced / Energy / Repairable barrier impact
      const barrierPower = barrier.type === "reinforced" ? 72 : barrier.type === "energy" ? 64 : 48;
      const armorMult = meteor.type === "armored" && barrier.type === "basic" ? 0.55 : meteor.armorFactor || 1;
      const meteorDamageTaken = barrierPower * armorMult;

      barrier.durability = Math.max(0, barrier.durability - barrierWear);
      barrier.hitFlash = 0.25;
      meteor.hp -= meteorDamageTaken;

      if (meteor.type === "cluster" && !meteor.hasSplit && meteor.splitCount > 0) {
        meteor.hasSplit = true;
        const baseAngle = Math.atan2(meteor.vy, meteor.vx);
        const speed = Math.max(130, Math.hypot(meteor.vx, meteor.vy) * 1.15);
        const MeteorCls = window.ME.Meteor;
        if (MeteorCls) {
          const offsets = [-0.42, 0, 0.42];
          for (const off of offsets) {
            const ang = baseAngle + off;
            spawnedFragments.push(
              new MeteorCls({
                type: "small",
                x: cp.x + nx * 10,
                y: cp.y + ny * 10,
                vx: Math.cos(ang) * speed,
                vy: Math.sin(ang) * speed,
                hp: 14,
                damage: 8,
                isFragment: true
              })
            );
          }
        }
      }

      if (meteor.hp <= 0) {
        meteor.dead = true;
        if (callbacks.onMeteorDestroyed) callbacks.onMeteorDestroyed(meteor, barrier);
      } else {
        // Meteor pushes through broken or weakened barrier with damped velocity
        meteor.x = cp.x + nx * (hitDist + 2);
        meteor.y = cp.y + ny * (hitDist + 2);
        if (!barrier.isDestroyed()) {
          // Non-reflective barrier bounces heavier meteor back slightly and slows it
          const dot = meteor.vx * nx + meteor.vy * ny;
          meteor.vx = (meteor.vx - 1.65 * dot * nx) * 0.72;
          meteor.vy = (meteor.vy - 1.65 * dot * ny) * 0.72;
          meteor.hitCooldown = 0.16;
        } else {
          meteor.vx *= 0.8;
          meteor.vy *= 0.8;
          meteor.hitCooldown = 0.1;
        }
        if (callbacks.onMeteorBlocked) callbacks.onMeteorBlocked(meteor, barrier);
      }

      if (barrier.isDestroyed() && callbacks.onBarrierDestroyed) {
        callbacks.onBarrierDestroyed(barrier);
      }

      return spawnedFragments;
    }
  }

  window.ME.closestPointOnSegment = closestPointOnSegment;
  window.ME.PhysicsSystem = PhysicsSystem;
})();
