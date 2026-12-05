'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { Reef, species, invertebrates } = require('../Aquarium/tank.js');
const { encodeReef, decodeReef, packText, unpackText } = require('../Aquarium/share.js');

const fishTypes = Object.keys(species), inverts = Object.keys(invertebrates);
const round1 = (n) => Math.round(n * 10) / 10;
const round5 = (n) => Math.round(n * 100000) / 100000;

function sampleTank(nFish, nInverts) {
  const s = Reef.fresh();
  s.time = 3600 * 20 + 0.4;
  s.fish = [];
  s.inverts = [];
  for (let i = 0; i < nFish; i++) {
    const type = fishTypes[(i * 7) % fishTypes.length];
    s.fish.push(i % 3 === 0
      ? { type, seed: Math.random(), born: -120 + i, stage: 'young', growthStart: s.time - 100 }
      : { type, seed: Math.random(), born: -120 + i, stage: 'mature' });
  }
  for (let i = 0; i < nInverts; i++) {
    s.inverts.push({ type: inverts[(i * 5) % inverts.length], seed: Math.random(), born: -120, site: i });
  }
  return s;
}

function assertSameReef(original, back) {
  assert.equal(back.fish.length, original.fish.length);
  assert.equal(back.inverts.length, original.inverts.length);
  original.fish.forEach((f, i) => {
    assert.equal(back.fish[i].type, f.type);
    assert.equal(back.fish[i].stage, f.stage);
    assert.equal(back.fish[i].seed, round5(f.seed));
    assert.equal(back.fish[i].born, round1(f.born));
  });
  original.inverts.forEach((f) => {
    const got = back.inverts.find((x) => x.site === f.site);
    assert.equal(got.type, f.type);
    assert.equal(got.seed, round5(f.seed));
  });
}

test('full tank survives encode, pack, unpack, decode', async () => {
  const s = sampleTank(36, 16);
  const packed = await packText(encodeReef(s));
  const back = decodeReef(await unpackText(packed));
  assert.ok(back);
  assertSameReef(s, back);
});

test('a full tank packs to a short link', async () => {
  const packed = await packText(encodeReef(sampleTank(36, 16)));
  assert.ok(packed.length < 1000, `packed length ${packed.length}`);
});

test('the #reef= prefix is accepted', () => {
  const text = encodeReef(sampleTank(5, 3));
  assert.ok(decodeReef('#reef=' + text));
});

test('empty reef round trips', async () => {
  const back = decodeReef(await unpackText(await packText(encodeReef({ time: 5, fish: [], inverts: [] }))));
  assert.equal(back.fish.length, 0);
  assert.equal(back.inverts.length, 0);
});

test('garbage that is not base64 is rejected', async () => {
  await assert.rejects(unpackText('!!not base64!!'));
});

test('packed data that decodes to nonsense gives null', async () => {
  const junk = await unpackText(await packText('hello world'));
  assert.equal(decodeReef(junk), null);
});

test('malformed and oversized text return null', () => {
  for (const bad of ['', 'garbage', '2;1;999:0.5:0:1;', '2;1;0:1.5:0:1;', 'x'.repeat(5000), null, 42]) {
    assert.equal(decodeReef(bad), null, JSON.stringify(bad));
  }
});