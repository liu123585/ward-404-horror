// Run with Node 24+ from any directory, passing the Sculta-produced GLB.
// stdout is the JS module; there is no Sculta dependency or GLB fetch in-game.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GLTFLoader } from '../../vendor/GLTFLoader.js';
const file=fs.readFileSync(process.argv[2]);
const {scene}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
const meshes=[];
scene.traverse(m=>{if(m.isMesh)meshes.push(m);});
assert.equal(meshes.length,1);
const g=meshes[0].geometry;
scene.updateMatrixWorld(true);
g.applyMatrix4(meshes[0].matrixWorld);
assert.equal(g.index.count,36);
g.computeBoundingBox();
for(const v of g.boundingBox.min.toArray())assert.ok(Math.abs(v+.5)<1e-6);
for(const v of g.boundingBox.max.toArray())assert.ok(Math.abs(v-.5)<1e-6);
const rounded=a=>JSON.stringify(Array.from(a,n=>Number(n.toFixed(7))));
console.log(`// Generated with Sculta 0.4.7 from tools/art-source/eng3-louver.sculta.
import { T } from './kit.js';

export const engineeringLouver = new T.BufferGeometry();
engineeringLouver.setAttribute('position', new T.Float32BufferAttribute(${rounded(g.attributes.position.array)}, 3));
engineeringLouver.setIndex(${rounded(g.index.array)});
engineeringLouver.computeVertexNormals();`);
