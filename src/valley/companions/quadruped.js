// 专注山谷：四足步态由实际走过的距离驱动。每只脚独立采样地面，身体用前后、左右坡度调整。
import * as THREE from 'three';
import { clamp, damp, footCycle, groundRig, joint, lerp, limb, oval, bendJoint } from './forms.js';

export function quadruped(parent, paint, heightAt, build, spec) {
  const { height, front, rear, width, stride, leg, socks, paw, footSize, hop = false } = spec;
  const root = joint(parent);
  const body = joint(root);
  const detail = build(body, paint);
  const terrain = groundRig(root, heightAt);
  const legs = [];
  for (const fore of [true, false]) {
    for (const sign of [-1, 1]) {
      const side = sign * width;
      const z = fore ? front : rear;
      const hip = new THREE.Vector3(side, fore ? 0 : -0.035, z);
      const upper = paint(leg, sign > 0 ? 0.09 : 0.12);
      const lower = paint(socks, sign > 0 ? 0.09 : 0.12);
      const draw = limb(root, [upper, lower], [footSize * (fore ? 0.88 : 1.36), footSize * 0.69, footSize * 0.57]);
      const foot = joint(root);
      const sole = footSize * 0.51;
      oval(foot, paint(paw, sign > 0 ? 0.09 : 0.12), [0, 0, 0.016], [footSize, sole, footSize * (fore ? 1.35 : 1.6)]);
      legs.push({ fore, sign, side, z, hip, foot, sole, draw, pole: new THREE.Vector3(sign * 0.15, 0, fore ? -1 : 1) });
    }
  }
  const hip = new THREE.Vector3(), knee = new THREE.Vector3();
  let phase = 0, walking = 0, pitch = 0, roll = 0;
  return {
    root, feet: legs.map(({ foot, sole }) => ({ node: foot, sole })), shoulderHeight: height,
    update({ dt, distance, speed, turn, time, seat, grounded }) {
      const travel = distance + Math.abs(turn) * 0.22;
      phase = (phase + travel / stride) % 1;
      walking = damp(walking, clamp(speed * 5 + Math.abs(turn) * 14, 0, 1), 16, dt);
      const groundMid = grounded ? terrain.ground(0, 0) : 0;
      const slope = grounded ? (terrain.ground(0, front) - terrain.ground(0, rear)) / (front - rear) : 0;
      const cross = grounded ? (terrain.ground(width, 0) - terrain.ground(-width, 0)) / (2 * width) : 0;
      pitch = damp(pitch, -clamp(Math.atan(slope), -0.55, 0.55), 16, dt);
      roll = damp(roll, clamp(Math.atan(cross), -0.45, 0.45), 16, dt);
      const wave = hop ? -Math.cos(phase * Math.PI * 2) : -Math.cos(phase * Math.PI * 4);
      const bounce = grounded ? walking * (1 - seat) * (hop ? 0.045 : 0.019) * wave : 0;
      body.position.set(0, height + groundMid + bounce - height * 0.29 * seat + Math.sin(time * 2.2) * 0.009, seat * 0.04);
      body.rotation.set(pitch - seat * 0.48, 0, roll, 'YXZ');
      for (const leg of legs) {
        const { fore, sign, side, z, foot, sole, pole } = leg;
        const offset = hop ? (fore ? 0.46 : 0) : (sign > 0 ? 0.5 : 0) + (fore ? 0.22 : 0);
        const step = footCycle((phase + offset) % 1, stride, hop ? 0.57 : 0.66, hop ? 0.17 : 0.12);
        const amount = walking * (1 - seat);
        const sitZ = fore ? z + 0.06 : z + height * 0.43;
        const footX = side * (1 + (fore ? -0.1 : 0.38) * seat);
        const footZ = lerp(z, sitZ, seat) + step.z * amount;
        const lift = step.y * amount + (grounded ? 0 : 0.13);
        terrain.place(foot, footX, footZ, lift, sole, grounded);
        hip.copy(leg.hip).applyQuaternion(body.quaternion).add(body.position);
        bendJoint(hip, foot.position, height * (fore ? 0.49 : 0.53), height * (fore ? 0.49 : 0.47), pole, knee);
        leg.draw(hip, knee, foot.position);
      }
      detail({ time, phase, walking, seat, pitch, roll, ground: terrain.ground, body, grounded });
    },
  };
}
