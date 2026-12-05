'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

test('coral current and displacement field stay finite and bounded', () => {
  const {coralCurrent, coralBounds, makeCoralField} = require('../Aquarium/coral.js');
  assert.ok(coralBounds.x >= 0 && coralBounds.y >= 0);
  assert.ok(coralBounds.width > 0 && coralBounds.height > 0);
  assert.ok(coralBounds.x + coralBounds.width <= 1672);
  assert.ok(coralBounds.y + coralBounds.height <= 941);

  for (let t = -100; t <= 1000; t += 7.25) {
    const [x, y] = coralCurrent(t);
    assert.ok(Number.isFinite(x) && Number.isFinite(y));
    assert.ok(Math.abs(x) <= 3.95 && Math.abs(y) <= 3.95);
    assert.ok(Math.hypot(x, y) <= 3.95 + 1e-10);
  }

  const field = makeCoralField();
  assert.equal(field.bytes.length, coralBounds.width * coralBounds.height * 4);
  assert.ok(field.moving.length <= coralBounds.width * coralBounds.height);
  for (const index of field.moving) {
    assert.ok(Number.isInteger(index) && index >= 0 && index < field.bytes.length / 4);
  }
  for (const byte of field.bytes) {
    const displacement = byte - 128;
    assert.ok(Number.isFinite(displacement));
    assert.ok(displacement >= -127 && displacement <= 127);
  }
});

test('collection profile rings describe finite, ordered normalized geometry', () => {
  const profiles = require('../Aquarium/profiles.js');
  assert.ok(Object.keys(profiles).length > 0);
  for (const [name, profile] of Object.entries(profiles)) {
    assert.ok(Array.isArray(profile.rings) && profile.rings.length >= 2, name);
    let previousX = -Infinity;
    for (const ring of profile.rings) {
      assert.equal(ring.length, 4, name);
      assert.ok(ring.every(Number.isFinite), name);
      const [x, top, bottom, thickness] = ring;
      assert.ok(x > previousX && x >= 0 && x <= 1, `${name}: x=${x}`);
      assert.ok(top >= 0 && top <= 1, `${name}: top=${top}`);
      assert.ok(bottom >= 0 && bottom <= 1 && bottom > top, `${name}: bottom=${bottom}`);
      assert.ok(thickness >= 0 && thickness <= 1, `${name}: thickness=${thickness}`);
      previousX = x;
    }
  }
});

test('the offline HTML entry references only local assets that exist', () => {
  const htmlPath = path.join(root, 'Aquarium', 'index.html');
  const html = fs.readFileSync(htmlPath, 'utf8');
  const tags = html.matchAll(/<(?:script|link)\b[^>]*>/gi);
  let references = 0;

  for (const match of tags) {
    const tag = match[0];
    const attribute = /\b(?:src|href)\s*=\s*["']([^"']+)["']/i.exec(tag);
    if (!attribute) continue;
    const reference = attribute[1];
    references++;
    assert.ok(!/^https?:\/\//i.test(reference), `external runtime URL: ${reference}`);
    assert.ok(!/^\/\//.test(reference), `protocol-relative runtime URL: ${reference}`);
    if (/^(?:data:|mailto:|#)/i.test(reference)) continue;

    const localPath = decodeURIComponent(reference.split(/[?#]/, 1)[0]);
    const absolute = path.resolve(path.dirname(htmlPath), localPath);
    assert.ok(absolute.startsWith(path.join(root, 'Aquarium') + path.sep), reference);
    assert.ok(fs.existsSync(absolute), `missing asset: ${reference}`);
  }
  assert.ok(references >= 10, 'expected the bundled scripts and stylesheet');
});

class FakeAudioContext {
  constructor() {
    this.state = 'running';
    this.currentTime = 0;
    this.destination = {};
    this.sources = [];
    this.resumeGate = null;
    this.suspensions = 0;
  }

  createGain() {
    return {
      gain: {value: 0, setTargetAtTime(value) { this.target = value; }},
      connect() {},
    };
  }

  createBufferSource() {
    const source = {started: false, loop: false, connect() {}, start() { this.started = true; }};
    this.sources.push(source);
    return source;
  }

  createBuffer(channels, length, rate) {
    return {
      rate,
      channels: Array.from({length: channels}, () => new Float32Array(length)),
      getChannelData(channel) { return this.channels[channel]; },
    };
  }

  resume() {
    return this.resumeGate ? this.resumeGate.promise : Promise.resolve();
  }

  suspend() {
    this.suspensions++;
    return Promise.resolve();
  }
}

test('rapid water toggles create one source and cancellation before startup is safe', async () => {
  const {waterPlayer} = require('../Aquarium/water.js');
  const OriginalAudioContext = global.AudioContext;
  const context = new FakeAudioContext();
  global.AudioContext = function AudioContext() { return context; };
  try {
    const player = waterPlayer();
    await Promise.all([player.set(true), player.set(false), player.set(true)]);
    assert.equal(context.sources.length, 1);
    assert.equal(context.sources[0].started, true);
    assert.equal(context.sources[0].loop, true);
    assert.equal(player.playing, true);

    const canceledContext = new FakeAudioContext();
    let releaseResume;
    canceledContext.resumeGate = {promise: new Promise(resolve => { releaseResume = resolve; })};
    global.AudioContext = function AudioContext() { return canceledContext; };
    const canceledPlayer = waterPlayer();
    const enabling = canceledPlayer.set(true);
    await canceledPlayer.set(false);
    releaseResume();
    await enabling;
    assert.equal(canceledContext.sources.length, 0);
    assert.equal(canceledPlayer.playing, false);
    await new Promise(resolve => setTimeout(resolve, 1150));
    assert.equal(canceledContext.suspensions, 1);
  } finally {
    global.AudioContext = OriginalAudioContext;
  }
});
