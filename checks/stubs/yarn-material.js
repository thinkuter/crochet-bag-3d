export const YARN = { beige: '#CFBC9C', black: '#161616' };
export function createYarnMaterial(THREE, { color = 'beige' } = {}) { return new THREE.MeshPhysicalMaterial({ color: YARN[color] || color, roughness: 0.8, sheen: 0.5 }); }
