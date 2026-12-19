export async function setupLighting(THREE, renderer, scene, { hdrUrl = null } = {}) {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();

  let envMap = null;
  let hdrTexture = null;

  if (hdrUrl) {
    // Probe the URL with fetch HEAD to avoid console 404 errors from the loader
    let urlOk = false;
    try {
      const resp = await fetch(hdrUrl, { method: 'HEAD', cache: 'no-store' });
      urlOk = resp.ok;
    } catch {
      urlOk = false;
    }

    if (urlOk) {
      let loader = null;
      try {
        const { RGBELoader } = await import('three/addons/loaders/RGBELoader.js');
        loader = new RGBELoader();
      } catch {
        try {
          const { HDRLoader } = await import('three/addons/loaders/HDRLoader.js');
          loader = new HDRLoader();
        } catch {
          loader = null;
        }
      }

      if (loader) {
        await new Promise((resolve) => {
          loader.load(
            hdrUrl,
            (texture) => {
              hdrTexture = texture;
              hdrTexture.mapping = THREE.EquirectangularReflectionMapping;
              envMap = pmremGenerator.fromEquirectangular(hdrTexture).texture;
              resolve();
            },
            undefined,
            () => resolve()
          );
        });
      }
    }
  }

  if (!envMap) {
    try {
      const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
      const roomEnv = new RoomEnvironment();
      envMap = pmremGenerator.fromScene(roomEnv).texture;
      roomEnv.dispose();
    } catch {
      // last resort: no environment
    }
  }

  if (envMap) {
    scene.environment = envMap;
  }
  scene.background = new THREE.Color(0x000000);

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  // Key light: warm, shadow-casting, tight frustum around bag (0.4 m cube)
  const keyLight = new THREE.DirectionalLight(0xfff5e6, 2.5);
  keyLight.position.set(0.25, 0.35, 0.35);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.05;
  keyLight.shadow.camera.far = 0.8;
  const frustumSize = 0.22;
  keyLight.shadow.camera.left = -frustumSize;
  keyLight.shadow.camera.right = frustumSize;
  keyLight.shadow.camera.top = frustumSize;
  keyLight.shadow.camera.bottom = -frustumSize;
  keyLight.shadow.bias = -0.0003;
  keyLight.shadow.normalBias = 0.001;
  scene.add(keyLight);

  // Rim light: cool, from behind
  const rimLight = new THREE.DirectionalLight(0xb8d0ff, 1.2);
  rimLight.position.set(-0.15, 0.2, -0.4);
  scene.add(rimLight);

  // Fill: soft hemisphere
  const fillLight = new THREE.HemisphereLight(0xffffee, 0x222233, 0.6);
  fillLight.position.set(0, 0.3, 0);
  scene.add(fillLight);

  return {
    dispose() {
      scene.remove(keyLight);
      scene.remove(rimLight);
      scene.remove(fillLight);
      if (hdrTexture) hdrTexture.dispose();
      if (envMap) envMap.dispose();
      pmremGenerator.dispose();
    }
  };
}
