// SPDX-License-Identifier: GPL-3.0-or-later
// CrochetPARADE adapter (T040): pattern text <-> stitch graph (C-7).
// pattern text -> stitch graph JSON -> node positions (attachPositions).
// Credit: CrochetPARADE (codeberg.org/crochetparade, GPL-3.0).
// Plain ES module, runs with Node 22. No npm packages, no CDNs.
// Units: not applicable (topological graph). No NaN: all ids/rows/colors are strings/numbers.

// ---------------------------------------------------------------------------
// Tokenizer
// ---------------------------------------------------------------------------

function tokenize(text) {
  const tokens = [];
  let i = 0;
  const n = text.length;
  while (i < n) {
    const ch = text[i];
    // whitespace / newline: separator
    if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') { i++; continue; }
    if (ch === '(') { tokens.push({ kind: 'lparen' }); i++; continue; }
    if (ch === ')') { tokens.push({ kind: 'rparen' }); i++; continue; }
    if (ch === '*') { tokens.push({ kind: 'star' }); i++; continue; }
    if (ch === ',') { tokens.push({ kind: 'comma' }); i++; continue; }
    // COLOR:name|#hex  (whole line)
    if (text.startsWith('COLOR:', i)) {
      const j = text.indexOf('\n', i);
      const line = j === -1 ? text.slice(i) : text.slice(i, j);
      const m = line.match(/^COLOR:([^|]*)\|(.*)$/);
      if (m) {
        tokens.push({ kind: 'color', name: m[1].trim(), hex: m[2].trim() });
      }
      i = j === -1 ? n : j + 1;
      continue;
    }
    // turn (keyword, must not be followed by a letter)
    if (text.startsWith('turn', i) && (i + 4 >= n || !/[a-zA-Z]/.test(text[i + 4]))) {
      tokens.push({ kind: 'turn' }); i += 4; continue;
    }
    // digits: either <count><stitchType> (e.g. 25ch) or a bare repeat count (14)
    if (/[0-9]/.test(ch)) {
      const m = text.slice(i).match(/^([0-9]+)([a-zA-Z]+)?/);
      const num = parseInt(m[1], 10);
      if (m[2]) {
        tokens.push({ kind: 'stitch', count: num, type: m[2].toLowerCase() });
      } else {
        tokens.push({ kind: 'number', value: num });
      }
      i += m[0].length;
      continue;
    }
    // any other character: skip (tolerant)
    i++;
  }
  return tokens;
}

// ---------------------------------------------------------------------------
// Parser: tokens -> nested command tree
// Commands:
//   { kind: 'color', name, hex }
//   { kind: 'stitch', type, count }
//   { kind: 'turn' }
//   { kind: 'repeat', times, body: [commands] }
// ---------------------------------------------------------------------------

function parseSequence(tokens, pos) {
  const commands = [];
  const len = tokens.length;
  while (pos < len) {
    const tok = tokens[pos];
    if (tok.kind === 'rparen') break; // handled by caller
    if (tok.kind === 'comma') { pos++; continue; }
    if (tok.kind === 'color') { commands.push(tok); pos++; continue; }
    if (tok.kind === 'stitch') {
      commands.push({ kind: 'stitch', type: tok.type, count: tok.count });
      pos++; continue;
    }
    if (tok.kind === 'turn') { commands.push({ kind: 'turn' }); pos++; continue; }
    if (tok.kind === 'lparen') {
      pos++; // consume '('
      const inner = parseSequence(tokens, pos);
      pos = inner.pos; // now at ')'
      if (pos < len && tokens[pos].kind === 'rparen') pos++; // consume ')'
      let times = 1;
      if (pos < len && tokens[pos].kind === 'star') {
        pos++; // consume '*'
        if (pos < len && tokens[pos].kind === 'number') {
          times = tokens[pos].value; pos++;
        }
      }
      commands.push({ kind: 'repeat', times, body: inner.commands });
      continue;
    }
    // unknown token: skip
    pos++;
  }
  return { commands, pos };
}

function parseCommands(text) {
  const tokens = tokenize(text);
  const top = parseSequence(tokens, 0);
  return top.commands;
}

// ---------------------------------------------------------------------------
// Emit commands into a flat list of stitch ops, tracking rows and color.
// ---------------------------------------------------------------------------

function emitOps(commands, state) {
  for (const cmd of commands) {
    if (cmd.kind === 'color') {
      state.color = { name: cmd.name, hex: cmd.hex };
      continue;
    }
    if (cmd.kind === 'turn') {
      state.row++;
      continue;
    }
    if (cmd.kind === 'stitch') {
      const count = Number.isFinite(cmd.count) && cmd.count > 0 ? cmd.count : 1;
      for (let k = 0; k < count; k++) {
        state.ops.push({
          kind: 'stitch',
          type: cmd.type,
          color: state.color ? { ...state.color } : { name: 'default', hex: '#000000' },
          row: state.row,
        });
      }
      continue;
    }
    if (cmd.kind === 'repeat') {
      const times = Number.isFinite(cmd.times) && cmd.times > 0 ? cmd.times : 1;
      for (let t = 0; t < times; t++) {
        emitOps(cmd.body, state);
      }
      continue;
    }
  }
}

// ---------------------------------------------------------------------------
// parse(text) -> graph
// ---------------------------------------------------------------------------

export function parse(text) {
  if (typeof text !== 'string') throw new Error('parse: text must be a string');
  const commands = parseCommands(text);
  const state = { row: 1, ops: [], color: { name: 'default', hex: '#000000' } };
  emitOps(commands, state);

  const stitches = [];
  const byRow = new Map(); // row -> array of stitch indices
  let idx = 0;
  for (const op of state.ops) {
    if (op.kind !== 'stitch') continue;
    const id = 's' + idx++;
    const stitch = {
      id,
      type: op.type,
      row: op.row,
      parents: [],
      color: op.color ? { ...op.color } : { name: 'default', hex: '#000000' },
    };
    stitches.push(stitch);
    let arr = byRow.get(op.row);
    if (!arr) { arr = []; byRow.set(op.row, arr); }
    arr.push(stitch);
  }

  // Assign parents: work back along the previous row after a turn.
  // Row 1 (foundation chain): no parents.
  // Row r > 1: stitch j in row r is worked into row r-1 stitch
  //   index (prevCount - 1 - j) mod prevCount (crochet convention: turn and work back).
  const rows = [...byRow.keys()].sort((a, b) => a - b);
  for (const row of rows) {
    const arr = byRow.get(row);
    if (row <= 1) continue; // foundation row: no parents
    const prev = byRow.get(row - 1);
    if (!prev || prev.length === 0) continue; // no previous row to work into
    const pc = prev.length;
    for (let j = 0; j < arr.length; j++) {
      const parentIndex = (pc - 1 - j) % pc;
      if (parentIndex < 0) parentIndex + pc; // guard (should not happen with %)
      arr[j].parents = [prev[parentIndex].id];
    }
  }

  return {
    source: text,
    lines: text.split('\n'),
    stitches,
    stitchCount: stitches.length,
    rowCount: rows.length,
    credit: 'CrochetPARADE (codeberg.org/crochetparade, GPL-3.0)',
  };
}

// ---------------------------------------------------------------------------
// toText(graph) -> original text, character for character (C-7 round trip)
// ---------------------------------------------------------------------------

export function toText(graph) {
  if (!graph) return '';
  if (typeof graph.source === 'string') return graph.source;
  if (Array.isArray(graph.lines)) return graph.lines.join('\n');
  return '';
}

// ---------------------------------------------------------------------------
// attachPositions(graph, layout) -> graph with finite [x,y,z] on stitches
// layout: { nodes: [ {x,y,z,id,type,color}, ... ] } from the CrochetPARADE solver.
// node i -> i-th stitch in order; stitches beyond the nodes get no position.
// ---------------------------------------------------------------------------

export function attachPositions(graph, layout) {
  if (!graph) return graph;
  const nodes = layout && Array.isArray(layout.nodes) ? layout.nodes : [];
  const result = {
    ...graph,
    stitches: graph.stitches.map((s, i) => {
      const s2 = { ...s, parents: [...s.parents], color: s.color ? { ...s.color } : undefined };
      if (i < nodes.length) {
        const nd = nodes[i];
        const x = Number(nd && nd.x);
        const y = Number(nd && nd.y);
        const z = Number(nd && nd.z);
        if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) {
          s2.position = [x, y, z];
        }
      }
      return s2;
    }),
  };
  return result;
}
