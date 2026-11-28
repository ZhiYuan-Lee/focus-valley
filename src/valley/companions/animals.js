// 专注山谷：兔子的长耳和跳步、奶牛猫的立尾与花斑、柴犬的卷尾，各自保留可辨认的轮廓。
import { curl, joint, oval, sculpt } from './forms.js';
import { quadruped } from './quadruped.js';

const beige = '#ae805d';
const cream = '#f1e3c8';
const soot = '#403a43';
const shiba = '#bd884f';
const rose = '#bc8280';

function eyesOn(head, paint, { x, y, z, width, yaw, color = '#352830', slit = false, timeOffset = 0 }) {
  const eyes = [-1, 1].map(side => {
    const eye = joint(head, side * x, y, z);
    eye.rotation.y = side * yaw;
    oval(eye, paint(color), [0, 0, 0], [width, width * 0.83, width * 0.48]);
    if (slit) oval(eye, paint('#302b35'), [0, 0, width * 0.41], [width * 0.29, width * 0.74, width * 0.20]);
    oval(eye, paint('#fff1cc'), [-0.25 * width, 0.26 * width, 0.4 * width], [width * 0.22, width * 0.19, width * 0.14]);
    return eye;
  });
  return time => {
    const blink = 1 - 0.91 * Math.max(0, 1 - Math.abs((time + timeOffset) % 5.6 - 3.4) * 12);
    for (const eye of eyes) eye.scale.y = blink;
  };
}

function buildCat(body, paint) {
  const fur = paint(cream, 0.06, soot);
  sculpt(body, fur, [
    [-0.45, 0, -0.04, 0, 0], [-0.375, 0, -0.048, 0.155, 0.157], [-0.21, 0, -0.06, 0.171, 0.172],
    [-0.015, 0, -0.08, 0.154, 0.156], [0.19, 0, -0.072, 0.161, 0.17], [0.335, 0, -0.012, 0.139, 0.146],
    [0.432, 0, 0.012, 0, 0],
  ], 'z', (x, y, z) => Math.max(y + 0.055 - Math.abs(z + 0.19) * 0.19 + x * 0.24, 0.165 - Math.hypot((x + 0.15) * 1.5, y + 0.108, (z - 0.16) * 0.87)), 32);
  const head = joint(body, 0, 0.105, 0.316);
  oval(head, fur, [0, 0.015, 0.017], [0.189, 0.160, 0.153], (x, y, z) => Math.max(y + 0.33 - Math.max(0, z) * 0.65, 0.53 - Math.hypot((x + 0.77) * 0.92, y - 0.02, z - 0.55)) - Math.max(0, 0.28 - Math.abs(x - 0.15)) * Math.max(0, z) * 3.8);
  for (const side of [-1, 1]) {
    const ear = joint(head, side * 0.112, 0.105, -0.027);
    sculpt(ear, paint(soot, 0.085, rose), [
      [-0.057, 0, 0, 0, 0], [-0.015, 0, 0, 0.082, 0.066], [0.044, side * 0.017, -0.015, 0.057, 0.048],
      [0.105, side * 0.036, -0.027, 0.031, 0.023], [0.146, side * 0.046, -0.037, 0, 0],
    ], 'y', (x, y, z) => z + y * 0.36 - 0.018 - Math.abs(x - side * y * 0.32) * 0.60, 24);
    oval(head, paint(cream), [side * 0.042, -0.043, 0.144], [0.061, 0.043, 0.046]);
  }
  oval(head, paint('#a36865'), [0, -0.021, 0.181], [0.026, 0.015, 0.015]);
  const blink = eyesOn(head, paint, {x:0.105, y:0.044, z:0.141, width:0.034, yaw:0.60, color:'#977d44', slit:true, timeOffset:2.6});
  const tail = joint(body, 0, 0.003, -0.39);
  curl(tail, paint(soot, 0.085), [[-0.025,0.06,0.041],[0.109,-0.128,0.056],[0.31,-0.24,0.048],
    [0.51,-0.269,0.041],[0.66,-0.25,0.036],[0.733,-0.18,0.027],[0.738,-0.109,0.0]]);
  return ({ time, walking, seat, pitch }) => {
    head.rotation.set(-pitch * 0.55 + 0.07 * seat, 0.26 * Math.sin(time * 0.85) * (1 - walking * 0.73), 0.038 * Math.sin(time * 1.3));
    tail.rotation.set(-0.09 - seat * 1.27, seat * 0.85 + Math.sin(time * 2.7) * 0.22, Math.sin(time * 1.8) * 0.17);
    blink(time);
  };
}

function buildShiba(body, paint) {
  const fur = paint(shiba, 0.06, cream);
  sculpt(body, fur, [
    [-0.44, 0, -0.025, 0, 0], [-0.37, 0, -0.034, 0.169, 0.166], [-0.228, 0, -0.051, 0.200, 0.187],
    [-0.014, 0, -0.047, 0.182, 0.186], [0.21, 0, -0.04, 0.204, 0.213], [0.335, 0, -0.017, 0.164, 0.184],
    [0.455, 0, -0.010, 0, 0],
  ], 'z', (x, y, z) => -y - 0.124 + Math.max(0, z - 0.07) * 0.50 - Math.abs(x) * 0.20, 32);
  const neck = oval(body, fur, [0, 0.099, 0.287], [0.169, 0.214, 0.175], (x, y, z) => z - 0.32 - y * 0.14 - Math.abs(x) * 0.15);
  neck.rotation.x = 0.37;
  const head = joint(body, 0, 0.169, 0.374);
  sculpt(head, fur, [
    [-0.165, 0, 0.041, 0, 0], [-0.105, 0, 0.039, 0.145, 0.126], [-0.026, 0, 0.029, 0.201, 0.147],
    [0.064, 0, 0.022, 0.192, 0.134], [0.117, 0, 0.001, 0.136, 0.102], [0.177, 0, -0.026, 0.092, 0.056],
    [0.229, 0, -0.022, 0.058, 0.036], [0.246, 0, -0.024, 0, 0],
  ], 'z', (x, y, z) => -y - 0.018 + 0.12 * Math.abs(x) + z * 0.15, 36);
  for (const side of [-1, 1]) {
    const ear = joint(head, side * 0.111, 0.135, -0.012);
    sculpt(ear, paint(shiba, 0.085, '#b5836f'), [
      [-0.062, 0, 0, 0, 0], [-0.023, 0, 0, 0.074, 0.053], [0.032, side * 0.014, -0.001, 0.051, 0.04],
      [0.088, side * 0.026, -0.014, 0.025, 0.02], [0.117, side * 0.032, -0.021, 0, 0],
    ], 'y', (x, y, z) => z + y * 0.39 - 0.015 - Math.abs(x - side * y * 0.29) * 0.57, 22);
    const eyebrow = oval(head, paint(cream), [side * 0.125, 0.093, 0.118], [0.033, 0.012, 0.020]);
    eyebrow.rotation.y = side * 0.69;
  }
  oval(head, paint('#493432'), [0, -0.012, 0.23], [0.056, 0.030, 0.031]);
  const blink = eyesOn(head, paint, {x:0.123, y:0.058, z:0.122, width:0.027, yaw:0.66, timeOffset:4});
  const tail = joint(body, 0, 0.061, -0.33);
  curl(tail, paint(shiba, 0.086), [[-0.07,0.03,0.049],[0.087,-0.14,0.081],[0.244,-0.181,0.091],
    [0.378,-0.108,0.094],[0.438,0.037,0.089],[0.394,0.167,0.074],[0.288,0.184,0.045],[0.205,0.124,0]]);
  return ({ time, walking, seat, pitch }) => {
    head.rotation.set(-pitch * 0.62 + seat * 0.12, 0.24 * Math.sin(time * 0.68) * (1 - walking), 0.045 * Math.cos(time * 1.5));
    tail.rotation.y = 0.12 * Math.sin(time * 2.4) + walking * 0.11 * Math.sin(time * 4.8) + seat * 0.34;
    blink(time);
  };
}

export const createCat = (parent, paint, heightAt) => quadruped(parent, paint, heightAt, buildCat, {
  height: 0.55, front: 0.216, rear: -0.303, width: 0.112, stride: 0.58,
  leg: cream, socks: cream, paw: cream, footSize: 0.039,
});
export const createShiba = (parent, paint, heightAt) => quadruped(parent, paint, heightAt, buildShiba, {
  height: 0.64, front: 0.256, rear: -0.278, width: 0.124, stride: 0.64,
  leg: shiba, socks: cream, paw: cream, footSize: 0.054,
});
