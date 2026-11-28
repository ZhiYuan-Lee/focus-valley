// 专注山谷：白兔样稿。耳朵和背线以 v4 设定图为基准，四肢使用兔子的蹬地与落地顺序。
import * as THREE from 'three';
import { bendJoint, clamp, damp, footCycle, groundRig, joint, lerp, oval, sculpt } from '../forms.js';
import { articulatedMesh, paintShadows } from './limb.js';

const WHITE = '#e8e0d0';
const EAR = '#d69d91';
const NOSE = '#9f6f60';
const FRONT = 0.191, BACK = -0.233;
const STRIDE = 0.69;
const SOLE = 0.037;

function rabbitBody(body, paint) {
  const fur = paint(WHITE, 0.064);
  // V4 silhouette: one low rounded flank and a chest that flows from the jaw to the forelegs.
  const skin = sculpt(body, fur, [
    [-0.391, 0, -0.015, 0, 0], [-0.371, 0, -0.021, 0.103, 0.123],
    [-0.327, 0, -0.004, 0.170, 0.187], [-0.251, 0, 0.010, 0.198, 0.205],
    [-0.131, 0, 0.007, 0.190, 0.199], [-0.022, 0, -0.009, 0.160, 0.168],
    [0.068, 0, -0.006, 0.141, 0.163], [0.111, 0, 0.027, 0.127, 0.191],
    [0.152, 0, 0.072, 0.127, 0.218], [0.192, 0, 0.089, 0.126, 0.220],
    [0.234, 0, 0.107, 0.122, 0.198], [0.270, 0, 0.126, 0.109, 0.163],
    [0.306, 0, 0.160, 0.091, 0.115], [0.343, 0, 0.172, 0.073, 0.077],
    [0.368, 0, 0.170, 0.057, 0.051], [0.384, 0, 0.171, 0.032, 0.025], [0.397, 0, 0.172, 0, 0],
  ], 'z', undefined, 42);
  const position = skin.geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
  const bind = position.array.slice();
  const headWeights = new Float32Array(position.count);
  for (let i = 0; i < headWeights.length; i++) {
    const y = position.getY(i), z = position.getZ(i);
    headWeights[i] = THREE.MathUtils.smoothstep(z + 0.36 * y, 0.169, 0.304) * THREE.MathUtils.smoothstep(y, -0.089, 0.141);
  }
  paintShadows(skin.geometry, (x, y, z) => Math.min(-0.097 - y + Math.abs(x) * 0.20, 0.285 - z));
  const bindPoint = new THREE.Vector3(), posed = new THREE.Vector3();
  const tail = joint(body, 0, -0.089, -0.369);
  sculpt(tail, fur, [
    [-0.119, 0.006, 0.048, 0, 0], [-0.107, 0.006, 0.034, 0.037, 0.040],
    [-0.077, 0.002, 0.018, 0.055, 0.066], [-0.046, 0, 0.012, 0.059, 0.063],
    [-0.001, 0, 0.008, 0.058, 0.050], [0.043, 0, 0, 0, 0],
  ], 'z');
  const head = joint(body, 0, 0.179, 0.220);
  oval(head, paint(NOSE, 0.065), [0, 0.010, 0.176], [0.016, 0.010, 0.015]);
  const ears = [], eyes = [];
  for (const sign of [-1, 1]) {
    const ear = joint(head, sign * 0.066, 0.115, -0.046);
    sculpt(ear, paint(WHITE, 0.064, EAR), [
      [-0.031, 0, 0, 0, 0], [0.017, 0, 0, 0.033, 0.034], [0.079, 0.009, -0.010, 0.054, 0.029],
      [0.164, 0.015, -0.026, 0.062, 0.024], [0.246, 0.019, -0.045, 0.051, 0.019],
      [0.304, 0.023, -0.059, 0.024, 0.013], [0.319, 0.024, -0.062, 0, 0],
    ], 'y', (x, y, z) => Math.min(z + y * 0.234 - 0.014 - Math.abs(x - 0.015) * 0.448, y - 0.038, 0.300 - y), 32);
    ear.scale.y = sign < 0 ? 1.03 : 0.92;
    ears.push(ear);
    const eye = joint(head, sign * 0.083, 0.054, 0.076);
    eye.rotation.y = sign * 0.92;
    eye.rotation.z = sign * 0.12;
    oval(eye, paint('#473b35', 0.064), [0, 0, 0.006], [0.018, 0.019, 0.009]);
    oval(eye, paint('#f9f3e3', 0.064), [-0.004, 0.006, 0.014], [0.0028, 0.0030, 0.0018]);
    eyes.push(eye);
  }
  return (time, phase, moving, seat, steep) => {
    const bounce = Math.sin(phase * Math.PI * 2);
    head.rotation.set(-steep * 0.58 + moving * bounce * 0.10 + seat * 0.045,
      Math.sin(time * 0.77) * (1 - moving) * 0.19, Math.sin(time * 1.08) * 0.026);
    ears[0].rotation.set(-0.15 - moving * (0.39 + bounce * 0.14) + 0.047 * Math.sin(time * 4), -0.12, 0.18);
    ears[1].rotation.set(-0.61 - moving * (0.27 + bounce * 0.12) - 0.053 * Math.sin(time * 4 + 0.5), 0.20, -0.28);
    tail.rotation.x = moving * bounce * 0.13 - 0.15 * seat;
    const blink = 1 - 0.91 * Math.max(0, 1 - Math.abs((time + 1.9) % 5.7 - 4.0) * 12);
    for (const eye of eyes) eye.scale.y = blink;
    for (let i = 0; i < headWeights.length; i++) {
      if (!headWeights[i]) continue;
      bindPoint.fromArray(bind, i * 3);
      posed.copy(bindPoint).sub(head.position).applyQuaternion(head.quaternion).add(head.position);
      bindPoint.lerp(posed, headWeights[i]);
      position.setXYZ(i, bindPoint.x, bindPoint.y, bindPoint.z);
    }
    position.needsUpdate = true;
    skin.geometry.computeVertexNormals();
  };
}

export function createWhiteRabbit(parent, paint, heightAt) {
  const root = joint(parent);
  const body = joint(root);
  const poseFace = rabbitBody(body, paint);
  const terrain = groundRig(root, heightAt);
  const legs = [];
  for (const fore of [true, false]) {
    for (const side of [-1, 1]) {
      const foot = joint(root);
      const points = Array.from({ length: 4 }, () => new THREE.Vector3());
      const profile = fore ? [
        [0, 0.061, 0.069], [0.34, 0.072, 0.079], [0.68, 0.056, 0.056], [1, 0.043, 0.047],
        [1.61, 0.032, 0.031], [2, 0.038, 0.031], [2.6, 0.044, 0.027], [2.82, 0.036, 0.023], [3, 0.001, 0.001],
      ] : [
        [0, 0.089, 0.106], [0.38, 0.122, 0.136], [0.78, 0.113, 0.113], [1.08, 0.080, 0.070],
        [1.62, 0.052, 0.047], [2, 0.046, 0.034], [2.43, 0.053, 0.030], [2.76, 0.051, 0.028], [3, 0.001, 0.001],
      ];
      const deform = articulatedMesh(root, paint(fore ? WHITE : '#e5dccb', 0.064), profile, points, 18,
        (at, cos, sin) => Math.min(at - 0.55, 2.68 - at, -side * cos - 0.34 + sin * 0.24));
      legs.push({ fore, side, foot, points, deform });
    }
  }
  const pole = new THREE.Vector3(), ankle = new THREE.Vector3(), toe = new THREE.Vector3();
  let phase = 0, moving = 0, slope = 0, roll = 0;
  return {
    root, feet: legs.map(({ foot, fore }) => ({ node: foot, sole: SOLE, fore })), shoulderHeight: 0.55,
    update({ dt, distance, speed, turn, time, seat, grounded }) {
      const travel = distance + Math.abs(turn) * 0.12;
      phase = (phase + travel / STRIDE) % 1;
      moving = damp(moving, clamp(speed * 4 + Math.abs(turn) * 6, 0, 1), 13, dt);
      const gait = moving * (1 - seat);
      const height = grounded ? terrain.ground(0, 0) : 0;
      const tilt = grounded ? (terrain.ground(0, FRONT) - terrain.ground(0, BACK)) / (FRONT - BACK) : 0;
      const sideTilt = grounded ? (terrain.ground(0.17, 0) - terrain.ground(-0.17, 0)) / 0.34 : 0;
      slope = damp(slope, -clamp(Math.atan(tilt), -0.53, 0.53), 16, dt);
      roll = damp(roll, clamp(Math.atan(sideTilt), -0.37, 0.37), 16, dt);
      // Hind toes push off before the front pair lands. The chest rises on push-off and dips on landing.
      const lift = Math.sin(Math.PI * clamp((phase - 0.22) / 0.45, 0, 1)) ** 2;
      const nod = Math.sin(phase * Math.PI * 2 - 0.84);
      body.position.set(0, height + 0.301 - 0.022 * seat + gait * (0.100 * lift + 0.038) + Math.sin(time * 2.6) * 0.006, -seat * 0.035);
      body.rotation.set(slope - 0.045 * seat - gait * nod * 0.111, 0, roll, 'YXZ');
      for (const { fore, side, foot, points, deform } of legs) {
        const offset = fore ? 0.43 : 0;
        const step = footCycle((phase + offset + (side > 0 ? 0.01 : 0)) % 1, STRIDE, fore ? 0.43 : 0.47, fore ? 0.123 : 0.16);
        const x = side * (fore ? lerp(0.097, 0.084, seat) : lerp(0.133, 0.153, seat));
        const z = (fore ? FRONT + 0.035 * (1 - gait) : BACK + 0.041 * (1 - gait)) + step.z * gait;
        terrain.place(foot, x, z, step.y * gait + (grounded ? 0 : 0.092), SOLE, grounded);
        const [hip, knee, hock, tip] = points;
        hip.set(side * (fore ? 0.091 : 0.122), fore ? -0.062 : -0.008, fore ? 0.199 : -0.224);
        hip.applyQuaternion(body.quaternion).add(body.position);
        ankle.set(0, fore ? 0.006 : 0.012 + 0.041 * gait * (1 - step.y / 0.16), fore ? -0.020 : -0.109);
        toe.set(0, -0.009, fore ? 0.072 : 0.139);
        hock.copy(ankle).applyQuaternion(foot.quaternion).add(foot.position);
        tip.copy(toe).applyQuaternion(foot.quaternion).add(foot.position);
        pole.set(side * (fore ? 0.08 : 0.55), fore ? 0.035 : 0.19, fore ? -1 : 1);
        bendJoint(hip, hock, fore ? 0.128 : 0.198, fore ? 0.140 : 0.203, pole, knee);
        deform();
      }
      poseFace(time, phase, gait, seat, slope);
    },
  };
}
