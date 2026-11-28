// 专注山谷：同一套山谷光照、雾与后处理描线，所有角色共用三档色阶。
import * as THREE from 'three';
import { COMMON } from '../../lib/index.js';

const vertex = /* glsl */ `
in float aMark;
in float aPaintShade;
out vec3 vWorld;
out vec3 vNormal;
out float vMark;
out float vPaintShade;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormal = transpose(inverse(mat3(modelMatrix))) * normal;
  vMark = aMark;
  vPaintShade = aPaintShade;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const fragment = /* glsl */ `
${COMMON}
in vec3 vWorld;
in vec3 vNormal;
in float vMark;
in float vPaintShade;
uniform vec3 uPaint;
uniform vec3 uMark;
uniform float uInk;
layout(location = 0) out vec4 outC;
void main() {
  float edge = max(fwidth(vMark), 0.001);
  vec3 base = mix(uPaint, uMark, smoothstep(-edge, edge, vMark));
  float open = openAt(vWorld.xz);
  float facing = dot(normalize(vNormal), uSunDir);
  float light = facing - (1.0 - open) * 0.72;
  float aa = clamp(fwidth(light) * 0.6, 0.01, 0.08);
  vec3 grey = vec3(dot(uSkyColor, vec3(0.333)));
  vec3 sky = mix(grey, uSkyColor, 0.32) * 1.23 + 0.24;
  vec3 sun = uSunColor * 0.43 + uSkyColor * 0.34 + 0.22;
  vec3 deep = base * sky * vec3(0.39, 0.43, 0.57);
  vec3 shade = base * sky * vec3(0.67, 0.69, 0.79);
  vec3 color = mix(deep, shade, smoothstep(-0.52-aa, -0.52+aa, light));
  color = mix(color, base * sun, smoothstep(0.09-aa, 0.09+aa, light));
  float edgeShade = max(fwidth(vPaintShade), 0.002);
  float paintedShade = smoothstep(-edgeShade, edgeShade, vPaintShade);
  color = mix(color, min(color, shade), paintedShade * 0.83);
  outC = vec4(applyFog(color, vWorld), uInk);
}
`;

export function characterPaint(field) {
  const cache = new Map();
  return (color, ink = 0.06, marking = color) => {
    const key = `${color}/${ink}/${marking}`;
    if (!cache.has(key)) {
      const material = new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3,
        uniforms: {
          ...field.uniforms,
          uPaint: { value: new THREE.Color(color) },
          uMark: { value: new THREE.Color(marking) },
          uInk: { value: ink },
        },
        vertexShader: vertex,
        fragmentShader: fragment,
      });
      material.defaultAttributeValues.aMark = [-1];
      material.defaultAttributeValues.aPaintShade = [-1];
      cache.set(key, material);
    }
    return cache.get(key);
  };
}
