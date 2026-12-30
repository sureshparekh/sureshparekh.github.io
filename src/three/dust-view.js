import * as THREE from "three";
import { DUST_GLSL, dustUniforms } from "./dust-volume.js";
import { QUAD_VERT } from "./shaders.js";
import { DEPTH_GLSL } from "./depth.js";

// The dust in front of every point of the picture, worked out once per camera position: 24 depth layers in 6 tiles of
// 4 channels, each the extinction from the camera to that depth. Particles then only have to look it up.
const FRAG = n => `
#define DSTEPS 1
${DUST_GLSL(n)}
${DEPTH_GLSL}
uniform vec3 uRight, uUp, uF; uniform float uSub;
in vec2 vUv; out vec4 outColor;
void main() {
  vec2 g = vUv * vec2(3.0, 2.0); float tile = floor(g.x) + 3.0 * floor(g.y); vec2 s = fract(g) * 2.0 - 1.0;
  vec3 ray = uF + s.x * uRight + s.y * uUp; float l = length(ray), sum = 0.0, prev = 0.0, w; int last = int(tile) * 4 + 4, sub = int(uSub);
  vec4 L = layers(s); float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  for (int k = 0; k < last; k++) {
    for (int i = 0; i < sub; i++) {
      w = depthOf(L, (float(k) + float(i + 1) / uSub) / 24.0);
      if (w > 0.0) sum += dustAt(uCam + ray * mix(max(prev, 0.0), w, j)) * (w - max(prev, 0.0)) * l;
      prev = w;
    }
    int c = k - last + 4; if (c == 0) outColor.r = sum; else if (c == 1) outColor.g = sum; else if (c == 2) outColor.b = sum; else if (c == 3) outColor.a = sum;
  }
}`;

export class DustView {
  constructor(gal, tex) {
    const rt = (w, h) => new THREE.WebGLRenderTarget(w * 3, h * 2, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    this.low = rt(112, 64); this.high = rt(288, 162);
    this.shared = { uDV: { value: this.low.texture }, uDSize: { value: new THREE.Vector2(112, 64) }, uDep: { value: new THREE.Vector2() }, uTilt: { value: new THREE.Vector4() } }; // the particle materials read these
    this.mat = new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: QUAD_VERT, fragmentShader: FRAG(tex.length), depthTest: false, depthWrite: false, blending: THREE.NoBlending,
      uniforms: { ...dustUniforms(gal, tex), uDep: this.shared.uDep, uTilt: this.shared.uTilt, uCam: { value: new THREE.Vector3() }, uAv: { value: new THREE.Vector3() }, uRight: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uF: { value: new THREE.Vector3() }, uSub: { value: 2 } },
    });
    this.scene = new THREE.Scene(); this.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat)); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.key = "";
  }

  update(renderer, cam, dist, fine) {
    const key = [...cam.position.toArray(), ...cam.quaternion.toArray(), cam.aspect, cam.fov].join();
    if (key === this.key && (this.fine || !fine)) return;
    this.key = key; this.fine = fine;
    const u = this.mat.uniforms, t = Math.tan((cam.fov / 2) * Math.PI / 180), e = cam.matrixWorld.elements, rt = fine ? this.high : this.low;
    u.uCam.value.copy(cam.position); u.uRight.value.set(e[0], e[1], e[2]).multiplyScalar(t * cam.aspect); u.uUp.value.set(e[4], e[5], e[6]).multiplyScalar(t); u.uF.value.set(-e[8], -e[9], -e[10]);
    u.uSub.value = fine ? 4 : 2; u.uDep.value.set(dist, Math.min(1, Math.max(0, Math.log(dist / 0.03) / Math.log(10)))); u.uTilt.value.set(u.uRight.value.z, u.uUp.value.z, u.uF.value.z, cam.position.z);
    renderer.setRenderTarget(rt); renderer.render(this.scene, this.cam); renderer.setRenderTarget(null);
    this.shared.uDV.value = rt.texture; this.shared.uDSize.value.set(rt.width / 3, rt.height / 2);
  }
}
