// 专注山谷：保留原作草帽与披风，只在专注休息时给原骨架接入坐姿。
import * as THREE from 'three';
import { bendJoint, groundRig, joint } from './forms.js';

const X_AXIS = new THREE.Vector3(1, 0, 0);

// Aim a joint at a world-space target without changing the length or the twist of the bone.
function limbSolver() {
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const knee = new THREE.Vector3(), direction = new THREE.Vector3(), aim = new THREE.Vector3();
  const delta = new THREE.Quaternion(), world = new THREE.Quaternion(), parent = new THREE.Quaternion();
  function aimAt(bone, child, target) {
    bone.getWorldPosition(direction);
    aim.subVectors(target, direction).normalize();
    direction.subVectors(child.getWorldPosition(b), direction).normalize();
    delta.setFromUnitVectors(direction, aim);
    bone.quaternion.copy(bone.parent.getWorldQuaternion(parent).invert()
      .multiply(delta).multiply(bone.getWorldQuaternion(world)));
  }
  return (start, middle, end, target, pole) => {
    start.getWorldPosition(a);
    middle.getWorldPosition(b);
    end.getWorldPosition(c);
    bendJoint(a, target, a.distanceTo(b), b.distanceTo(c), pole, knee);
    aimAt(start, middle, knee);
    aimAt(middle, end, target);
  };
}

function bootProbes(mesh) {
  const byFoot = [new Map(), new Map()];
  const positions = mesh.geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const cells = byFoot[x > 0 ? 0 : 1];
    const key = Math.floor(x / 0.022) + ':' + Math.floor(positions.getZ(i) / 0.032);
    const before = cells.get(key);
    if (before === undefined || positions.getY(i) < positions.getY(before)) cells.set(key, i);
  }
  return byFoot.map(cells => [...cells.values()]);
}

function bindSeatedPose({ root, model, bones, boots, heightAt }) {
  const terrain = groundRig(root, heightAt);
  const poseTarget = new THREE.Object3D();
  const solve = limbSolver();
  const probes = bootProbes(boots);
  const target = new THREE.Vector3(), worldPole = new THREE.Vector3(), point = new THREE.Vector3();
  const hipPoint = new THREE.Vector3(), bias = new THREE.Vector3();
  const footRotation = new THREE.Quaternion(), footYaw = new THREE.Quaternion(), rest = new THREE.Quaternion();
  const footOffset = new THREE.Vector3(0, 0.092, -0.067);
  const bindMatrix = bone => boots.skeleton.boneInverses[boots.skeleton.bones.indexOf(bone)];
  const bindRotation = matrix => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(matrix));
  const sides = ['l', 'r'].map(side => {
    const foot = bones[`foot_${side}`], ball = bones[`ball_${side}`];
    return {
      sign: side === 'l' ? 1 : -1, foot, ball,
      thigh: bones[`thigh_${side}`], shin: bones[`calf_${side}`],
      upper: bones[`upperarm_${side}`], fore: bones[`lowerarm_${side}`], hand: bones[`hand_${side}`],
      bindFoot: bindRotation(bindMatrix(foot).clone().invert()),
      bindBall: bindRotation(bindMatrix(foot).clone().multiply(bindMatrix(ball).clone().invert())),
      animatedFoot: new THREE.Vector3(),
    };
  });

  function soleGap(indices) {
    let gap = Infinity;
    for (const i of indices) {
      boots.getVertexPosition(i, point).applyMatrix4(boots.matrixWorld);
      gap = Math.min(gap, point.y - heightAt(point.x, point.z));
    }
    return gap;
  }

  function alignSoles(seated) {
    // Read the boots after both toe bones have inherited the new pose.
    model.updateMatrixWorld(true);
    const gaps = probes.map(soleGap);
    const support = gaps[0] <= gaps[1] ? 0 : 1;
    const onTerrain = root.position.y - heightAt(root.position.x, root.position.z) < 0.065;
    for (const [i, { foot, shin, thigh }] of sides.entries()) {
      let lift = Math.max(0, 0.006 - gaps[i]);
      if ((i === support || seated > 0.9) && onTerrain && gaps[i] > 0.018) lift = Math.max(-0.06, 0.012 - gaps[i]);
      if (Math.abs(lift) < 0.001) continue;
      foot.getWorldQuaternion(footRotation);
      foot.getWorldPosition(target).y += lift;
      worldPole.subVectors(shin.getWorldPosition(point), thigh.getWorldPosition(hipPoint));
      worldPole.normalize().add(bias.set(0, 0, 0.14).applyQuaternion(root.quaternion));
      solve(thigh, shin, foot, target, worldPole);
      foot.quaternion.copy(foot.parent.getWorldQuaternion(rest).invert().multiply(footRotation));
    }
  }

  return ({ seat, grounded }) => {
    const seated = THREE.MathUtils.smoothstep(seat, 0, 1);
    if (seated < 0.0001) return;
    model.updateMatrixWorld(true);
    for (const { foot, animatedFoot } of sides) foot.getWorldPosition(animatedFoot);
    const pelvis = bones.pelvis;
    const hipsBack = -0.212;
    target.set(0, (grounded ? terrain.ground(0, hipsBack) : 0) + 0.232, hipsBack);
    pelvis.position.lerp(pelvis.parent.worldToLocal(root.localToWorld(target)), seated);
    bones.spine_01.quaternion.premultiply(rest.setFromAxisAngle(X_AXIS, 0.19 * seated));
    for (const { sign, foot, ball, thigh, shin, bindFoot, bindBall, animatedFoot } of sides) {
      terrain.place(poseTarget, sign * 0.148, sign < 0 ? 0.37 : 0.30, 0.012, 0, grounded);
      footYaw.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, sign * 0.12);
      target.copy(footOffset).applyQuaternion(footYaw).applyQuaternion(poseTarget.quaternion).add(poseTarget.position);
      root.localToWorld(target);
      point.copy(animatedFoot).lerp(target, seated);
      footRotation.copy(root.quaternion).multiply(poseTarget.quaternion).multiply(footYaw).multiply(bindFoot);
      footRotation.slerp(foot.getWorldQuaternion(rest), 1 - seated);
      worldPole.set(sign * 0.18, 1, 0.35).applyQuaternion(root.quaternion);
      solve(thigh, shin, foot, point, worldPole);
      foot.quaternion.copy(foot.parent.getWorldQuaternion(rest).invert().multiply(footRotation));
      ball.quaternion.slerp(bindBall, seated);
    }
    if (grounded) alignSoles(seated);
    for (const { sign, upper, fore, hand, shin } of sides) {
      hand.getWorldPosition(target);
      shin.getWorldPosition(point);
      point.add(worldPole.set(sign * 0.012, 0.064, 0.016).applyQuaternion(root.quaternion));
      target.lerp(point, seated);
      worldPole.set(sign * 0.70, -0.55, -0.57).applyQuaternion(root.quaternion);
      solve(upper, fore, hand, target, worldPole);
    }
  };
}

/** The selectable original wears its real cloth and receives a seated pose only during breaks. */
export function createOriginal(parent, _paint, heightAt, source) {
  const root = joint(parent);
  const { object: model, bones } = source;
  const boots = source.meshes.find(mesh => mesh.name.includes('shoes'));
  const pose = bindSeatedPose({ root, model, bones, boots, heightAt });
  const snapshot = Object.values(bones).map(bone => ({
    bone, position: new THREE.Vector3(), rotation: new THREE.Quaternion(),
  }));
  let posed = false;
  return {
    root,
    usesOriginalModel: true,
    restorePose() {
      if (!posed) return;
      for (const { bone, position, rotation } of snapshot) {
        bone.position.copy(position);
        bone.quaternion.copy(rotation);
      }
      posed = false;
    },
    update(frame) {
      if (frame.seat < 0.001) return;
      model.quaternion.copy(root.quaternion);
      for (const { bone, position, rotation } of snapshot) {
        position.copy(bone.position);
        rotation.copy(bone.quaternion);
      }
      posed = true;
      pose(frame);
    },
  };
}
