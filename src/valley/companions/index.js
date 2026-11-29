// 专注山谷：把当前场景的 walker 与可见角色接在一起。
import * as THREE from 'three';
import { createCat, createShiba } from './animals.js';
import { createFox } from './fox.js';
import { angle, damp } from './forms.js';
import { createOriginal } from './original.js';
import { characterPaint } from './paint.js';
import { createWhiteRabbit } from './samples/white-rabbit.js';

export const DEFAULT_ROLE = '旅人';
export const ROLES = ['兔子', '狐狸', DEFAULT_ROLE, '奶牛猫', '柴犬'];
const TRAITS = {
  [DEFAULT_ROLE]: { create: createOriginal, distance: 1, target: 1.35, shadow: 1.75, seatDrop: 0.54, shadowDrop: 0.86, shadowBack: 0.215 },
  兔子: { create: createWhiteRabbit, distance: 0.78, target: 0.72, shadow: 0.77, step: 0.69, volume: 0.11 },
  狐狸: { create: createFox, distance: 0.79, target: 0.75, shadow: 0.87, step: 0.32, volume: 0.14 },
  奶牛猫: { create: createCat, distance: 0.77, target: 0.72, shadow: 0.79, step: 0.29, volume: 0.11 },
  柴犬: { create: createShiba, distance: 0.81, target: 0.78, shadow: 0.92, step: 0.33, volume: 0.14 },
};

export function createCompanions({ scene, field, wanderer, sounds }) {
  const group = new THREE.Group();
  group.name = 'Companions';
  scene.add(group);
  const paint = characterPaint(field);
  const cast = new Map();
  const previous = new THREE.Vector3(), contact = new THREE.Vector3();
  const planted = new Set();
  let role, actor, traits, resting = false, lookYaw = 0;
  let time = 0, seat = 0, footstep = 0, initialized = false;

  function syncVisibility() {
    wanderer.group.visible = group.visible && (!actor || actor.usesOriginalModel === true);
  }

  return {
    get role() { return role; },
    get actor() { return actor; },
    get yaw() { return actor?.root.rotation.y; },
    get seat() { return seat; },
    get canWalk() { return seat < 0.11; },
    get stepLength() { return traits?.step ?? 0.55; },
    get stepVolume() { return traits?.volume ?? 0.22; },
    get distance() { return traits?.distance ?? 1; },
    get target() { return (traits?.target ?? 1.35) - (traits?.seatDrop ?? 0.18) * seat; },
    get shadow() { return (traits?.shadow ?? 1.75) - (traits?.shadowDrop ?? 0) * seat; },
    get shadowBack() { return (traits?.shadowBack ?? 0) * seat; },
    set visible(value) {
      group.visible = value;
      syncVisibility();
    },
    restoreOriginalPose() { cast.get(DEFAULT_ROLE)?.restorePose(); },
    select(next) {
      next = ROLES.includes(next) ? next : DEFAULT_ROLE;
      if (next === role) return;
      actor?.restorePose?.();
      if (actor) actor.root.visible = false;
      role = next;
      traits = TRAITS[role];
      if (!cast.has(role)) {
        const model = traits.create(group, paint, field.heightAt, wanderer.man);
        model.root.name = role;
        cast.set(role, model);
      }
      actor = cast.get(role);
      actor.root.visible = true;
      syncVisibility();
      planted.clear();
      footstep = 0;
      initialized = false;
    },
    setResting(value, yaw) {
      resting = value;
      lookYaw = yaw;
    },
    update(dt, at, walkerYaw, grounded, pressSnow) {
      if (!actor) return;
      const { root } = actor;
      const distance = initialized ? Math.hypot(at.x - previous.x, at.z - previous.z) : 0;
      const speed = distance / Math.max(0.001, dt);
      const settling = resting && grounded && speed < 0.13;
      const want = settling ? lookYaw : walkerYaw;
      const delta = initialized ? angle(root.rotation.y, want) * (1 - Math.exp(-dt * (settling ? 4.3 : 13))) : 0;
      root.rotation.y = initialized ? root.rotation.y + delta : walkerYaw;
      seat = damp(seat, settling && Math.abs(angle(root.rotation.y, want)) < 0.28 ? 1 : 0, 4.5, dt);
      initialized = true;
      root.position.copy(at);
      previous.copy(at);
      time += dt;
      actor.update({ dt, distance, speed, turn: delta, time, seat, grounded });

      if (traits.step && grounded && speed > 0.25) {
        footstep += distance;
        if (footstep >= traits.step) {
          sounds.step(traits.volume);
          footstep %= traits.step;
        }
      }
      if (!pressSnow || !actor.feet || speed < 0.22 || !grounded) {
        planted.clear();
        return;
      }

      const dx = Math.sin(root.rotation.y), dz = Math.cos(root.rotation.y);
      for (const { node, sole } of actor.feet) {
        node.localToWorld(contact.set(0, -sole, 0));
        if (contact.y - field.heightAt(contact.x, contact.z) > 0.015) {
          planted.delete(node);
        } else if (!planted.has(node)) {
          pressSnow(contact.x, contact.z, dx, dz, 0.47);
          planted.add(node);
        }
      }
    },
  };
}
