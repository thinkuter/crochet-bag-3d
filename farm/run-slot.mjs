#!/usr/bin/env node
// usage: node farm/run-slot.mjs <part> <model1,model2,...>  : runs the agents of one job in parallel
// AGENT=jcode uses farm/jcode-agent.mjs (headless jcode, free routes) instead of farm/agent.mjs
import { spawn } from 'node:child_process';
const [, , part, list] = process.argv;
const script = process.env.AGENT === 'jcode' ? 'farm/jcode-agent.mjs' : 'farm/agent.mjs';
const models = list.split(',').filter(Boolean);
const runs = models.map((m, i) => new Promise(r => setTimeout(() => {
  const p = spawn(process.execPath, [script, part, m, 'out'], { stdio: 'inherit' });
  p.on('exit', r);
}, i * 4000)));
await Promise.all(runs);
