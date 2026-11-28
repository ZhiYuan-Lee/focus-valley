// 专注山谷：狐狸用赭橙、燕麦白和烟褐。狭长的吻、竖耳和长尾在远处也可识别。
import * as THREE from 'three';
import { joint, oval, sculpt } from './forms.js';
import { quadruped } from './quadruped.js';

const russet = '#c67542';
const cream = '#eee0bb';
const smoke = '#483332';
const inner = '#ba7970';

function buildFox(body, paint) {
  const coat = paint(russet, 0.06, cream);
  sculpt(body, coat, [
    [-0.49, 0, -0.055, 0, 0], [-0.44, 0, -0.047, 0.105, 0.11],
    [-0.34, 0, -0.045, 0.166, 0.161], [-0.19, 0, -0.074, 0.159, 0.142],
    [0.01, 0, -0.073, 0.132, 0.138], [0.18, 0, -0.065, 0.169, 0.178],
    [0.31, 0, -0.038, 0.168, 0.191], [0.43, 0, 0.008, 0.117, 0.13], [0.48, 0, 0.02, 0, 0],
  ], 'z', (x, y, z) => -0.155 - y + Math.max(0, z - 0.075) * 0.41 - Math.abs(x) * 0.12, 32);
  const neck = oval(body, coat, [0, 0.05, 0.352], [0.155, 0.231, 0.147], (x, y, z) => z - 0.30 - y * 0.46 - Math.abs(x) * 0.14);
  neck.rotation.x = 0.63;
  for (const sign of [-1, 1]) {
    const haunch = oval(body, paint(russet), [sign * 0.111, -0.103, -0.322], [0.107, 0.18, 0.151]);
    haunch.rotation.x = -0.49;
  }
  const head = joint(body, 0, 0.19, 0.432);
  sculpt(head, coat, [
    [-0.169, 0, 0.045, 0, 0], [-0.135, 0, 0.038, 0.118, 0.116],
    [-0.078, 0, 0.032, 0.174, 0.139], [0.005, 0, 0.028, 0.187, 0.138],
    [0.077, 0, 0.014, 0.171, 0.114], [0.133, 0, -0.006, 0.121, 0.076],
    [0.187, 0, -0.032, 0.077, 0.051], [0.245, 0, -0.041, 0.042, 0.031],
    [0.27, 0, -0.043, 0, 0],
  ], 'z', (x, y, z) => -y - 0.022 + z * 0.16 + Math.abs(x) * 0.17, 36);
  const ears = [-1, 1].map((side) => {
    const ear = joint(head, side * 0.118, 0.125, -0.044);
    sculpt(ear, paint(russet, 0.085, inner), [
      [-0.069, 0, 0, 0, 0], [-0.025, 0, 0, 0.086, 0.062], [0.04, side * 0.011, -0.015, 0.071, 0.047],
      [0.113, side * 0.028, -0.038, 0.045, 0.031], [0.177, side * 0.047, -0.052, 0.021, 0.016],
      [0.214, side * 0.054, -0.058, 0, 0],
    ], 'y', (x, y, z) => z + y * 0.49 - 0.018 - Math.abs(x - side * y * 0.24) * 0.57, 24);
    return ear;
  });
  const eyes = [-1, 1].map((side) => {
    const eye = joint(head, side * 0.134, 0.054, 0.104);
    eye.rotation.y = side * 0.8;
    eye.rotation.z = side * 0.24;
    oval(eye, paint('#713f2d'), [0, 0, -0.005], [0.046, 0.027, 0.02]);
    oval(eye, paint('#301f21'), [0, 0, 0.008], [0.026, 0.018, 0.015]);
    oval(eye, paint('#f1dfbf'), [-0.006, 0.005, 0.022], [0.0055, 0.0055, 0.0035]);
    return eye;
  });
  oval(head, paint(smoke), [0, -0.033, 0.247], [0.045, 0.027, 0.037]);

  const tail = joint(body, 0, -0.019, -0.41);
  sculpt(tail, coat, [
    [-0.956, 0.08, 0.049, 0, 0], [-0.915, 0.077, 0.017, 0.055, 0.055],
    [-0.83, 0.075, -0.035, 0.122, 0.102], [-0.72, 0.066, -0.069, 0.158, 0.131],
    [-0.57, 0.05, -0.075, 0.152, 0.139], [-0.4, 0.033, -0.042, 0.127, 0.126],
    [-0.22, 0.015, 0.013, 0.094, 0.099], [-0.07, 0.002, 0.017, 0.064, 0.064], [0.07, 0, 0, 0, 0],
  ], 'z', (x, y, z) => -z - 0.696 + x * 0.42 + y * 0.17, 32);
  const clearance = new THREE.Vector3();
  // Three cross-sections along the brush keep it clear when the fox curls it beside its seat.
  const tailSections = [[-0.124, -0.29], [-0.214, -0.57], [-0.133, -0.83]];
  return ({ time, phase, walking, seat, pitch, ground, body, grounded }) => {
    head.rotation.set(-pitch * 0.55 + seat * 0.18 + Math.sin(time * 2) * 0.033, Math.sin(time * 0.7) * (1 - walking) * 0.21, 0.04 * Math.sin(time * 1.1));
    const blink = 1 - 0.92 * Math.max(0, 1 - Math.abs((time + 0.7) % 5.1 - 3.6) * 11);
    for (const [i, ear] of ears.entries()) {
      ear.rotation.x = walking * 0.11 + Math.sin(time * 4 + i) * 0.035;
      eyes[i].scale.y = blink;
    }
    tail.rotation.set(-pitch - seat * 0.19 + Math.sin(phase * Math.PI * 2) * walking * 0.065,
      seat * 1.22 + Math.sin(time * 2.1) * (0.13 - seat * 0.08), 0, 'YXZ');
    if (grounded) {
      let lift = 0;
      for (const [y, z] of tailSections) {
        clearance.set(0, y, z).applyQuaternion(tail.quaternion).add(tail.position);
        clearance.applyQuaternion(body.quaternion).add(body.position);
        lift = Math.max(lift, (ground(clearance.x, clearance.z) - clearance.y + 0.028) / -z);
      }
      tail.rotation.x += Math.min(0.8, lift * 1.1);
    }
  };
}

export function createFox(parent, paint, heightAt) {
  return quadruped(parent, paint, heightAt, buildFox, {
    height: 0.63, front: 0.26, rear: -0.32, width: 0.113, stride: 0.63,
    leg: russet, socks: smoke, paw: smoke, footSize: 0.043,
  });
}
