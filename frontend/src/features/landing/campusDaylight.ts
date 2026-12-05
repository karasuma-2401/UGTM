import * as THREE from 'three';

// Capture the surrounding roofs, foliage and daylight once for reflections.
// The transparent overview can then use the same environment throughout the tour.
export function captureCampusDaylight(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  campus: THREE.Object3D,
) {
  const target = new THREE.WebGLCubeRenderTarget(64);
  const probe = new THREE.CubeCamera(0.12, 420, target);
  const tower = campus.getObjectByName('E_glass_tower');
  if (tower) probe.position.copy(tower.localToWorld(new THREE.Vector3(0, 18, 10)));
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(290, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 direction;
        void main(){direction=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
      fragmentShader: `varying vec3 direction;
        void main(){
          vec3 d=normalize(direction);
          vec3 sky=mix(vec3(0.75,0.82,0.87),vec3(0.16,0.36,0.65),smoothstep(0.0,0.95,d.y));
          float haze=pow(max(dot(d,normalize(vec3(-0.70,0.70,0.35))),0.0),24.0);
          gl_FragColor=vec4(mix(sky,vec3(0.99,0.90,0.72),haze*0.60),1.0);
        }`,
    }),
  );
  sky.position.copy(probe.position);
  scene.add(sky);
  try {
    probe.update(renderer, scene);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.48;
    return target;
  } catch (error) {
    target.dispose();
    throw error;
  } finally {
    scene.remove(sky);
    sky.geometry.dispose();
    sky.material.dispose();
  }
}
