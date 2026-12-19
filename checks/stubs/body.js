export function buildBody(THREE, { yarn }) { const g = new THREE.Group(); g.name = 'body'; g.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.07), yarn('beige', 'sc'))); return g; }
