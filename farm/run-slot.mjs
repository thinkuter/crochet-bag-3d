#!/usr/bin/env node
// usage: node farm/run-slot.mjs <part> <model1,model2,...>  : runs the agents of one job in parallel
import { spawn } from 'node:child_process';
const [, , part, list] = process.argv;
const models = list.split(',').filter(Boolean);
const runs = models.map((m, i) => new Promise(r => setTimeout(() => {
  const p = spawn(process.execPath, ['farm/agent.mjs', part, m, 'out'], { stdio: 'inherit' });
  p.on('exit', r);
}, i * 4000)));
await Promise.all(runs);
