'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { Reef, species, invertebrates } = require('../Aquarium/tank.js');
const { encodeReef, decodeReef, packText, unpackText } = require('../Aquarium/share.js');

const fishTypes = Object.keys(species), inverts = Object.keys(invertebrates);
const round1 = (n) => Math.round(n * 10) / 10;
const round5 = (n) => Math.round(n * 100000) / 100000;
const seedOut = (n) => Math.min(round5(n), 0.99999);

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
    assert.equal(back.fish[i].seed, seedOut(f.seed));
    assert.equal(back.fish[i].born, round1(f.born));
  });
  original.inverts.forEach((f) => {
    const got = back.inverts.find((x) => x.site === f.site);
    assert.equal(got.type, f.type);
    assert.equal(got.seed, seedOut(f.seed));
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
test('unpack accepts the maximum decoded payload length', async () => {
  const text = 'x'.repeat(4000);
  const packed = await packText(text);
  assert.equal(await unpackText(packed), text);
});

test('unpack rejects a small compressed input that expands past the decoded limit', async () => {
  const packed = await packText('x'.repeat(4001));
  assert.ok(packed.length < 100, `compressed input length ${packed.length}`);
  await assert.rejects(unpackText(packed), /bad share text/);
});


test('a fish and an invertebrate with a near-one seed survive encode and decode', () => {
  const s = Reef.fresh();
  s.time = 100;
  s.fish = [{ type: fishTypes[0], seed: 0.999999, born: -10, stage: 'mature' }];
  s.inverts = [{ type: inverts[0], seed: 0.999999, born: -10, site: 0 }];
  const back = decodeReef(encodeReef(s));
  assert.notEqual(back, null);
  assert.equal(back.fish.length, 1);
  assert.equal(back.inverts.length, 1);
  assert.ok(back.fish[0].seed < 1 && back.fish[0].seed >= 0.99999, `fish seed ${back.fish[0].seed}`);
  assert.ok(back.inverts[0].seed < 1 && back.inverts[0].seed >= 0.99999, `invert seed ${back.inverts[0].seed}`);
});

test('ordinary seeds encode and decode unchanged', () => {
  const s = Reef.fresh();
  s.time = 100;
  s.fish = [{ type: fishTypes[0], seed: 0.123456, born: -10, stage: 'mature' }];
  s.inverts = [{ type: inverts[0], seed: 0.5, born: -10, site: 0 }];
  const back = decodeReef(encodeReef(s));
  assert.notEqual(back, null);
  assert.equal(back.fish[0].seed, 0.12346);
  assert.equal(back.inverts[0].seed, 0.5);
});

test('unpack counts decoded UTF-16 length across multibyte chunks', async () => {
  const text = '🙂'.repeat(2000);
  assert.equal(text.length, 4000);
  assert.equal(await unpackText(await packText(text)), text);
});
