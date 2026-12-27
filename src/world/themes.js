// Art direction per world. Every level blends from dusk to dawn as its lanterns are lit, as the original climb did.
export const THEMES = [
  { // Pagoda Isles
    a: 0xff3b22, b: 0xcfe2ff, grass: [0x6f8f35, 0x8aa03c, 0xa3a048], rock: 0xe6d3c6, moss: .62, hill: 5, depth: 12, part: 'petal', partCol: [0xd8431f, 0xf0a030, 0xf7c3d2],
    flora: { kinds: ['maple', 'pine', 'maple', 'cherry'], trees: .20, grass: [0x6b9130, 0xa9b04c], ferns: 1, shrubs: .8, bloom: [0xf29ab8, null, 0xffffff], grassH: .25 },
    dusk: { zenith: 0x4256a8, horizon: 0xf4b69c, ground: 0x9a8ab4, sun: 0xffa870, sunI: 3.4, fog: 0xb79fb8, cloud: 0xffcdb8, shade: 0x6a659f, el: 17, az: -58, env: 1.30, exp: 1.02, stars: .5 }, dawn: { zenith: 0x1f6cc8, horizon: 0xb4d4f0, ground: 0xb4c6d8, sun: 0xffe2b2, sunI: 4.6, fog: 0xa6c6e6, cloud: 0xfff6ea, shade: 0x8fa6cc, el: 34, az: -48, env: 1.12, exp: 1.0, stars: 0 },
    grade: { sat: 1.16, tint: [1.01, 1, .985], lift: [.006, .002, .012] } },
  { // Glass Loom
    a: 0x18d8f0, b: 0xff7a5c, grass: [0x7fa89a, 0x9fc0ac, 0xb8c8b0], rock: 0xd5dbe8, moss: .12, hill: 2.2, depth: 9, terrace: .95, part: 'mote', partCol: [0x9be8ff, 0xffffff, 0xffc2b0],
    flora: { kinds: ['bonsai'], trees: .07, grass: [0x86b5a4, 0xc6d8c0], grassK: .5, ferns: .2, shrubs: .35, vines: .25, shrub: [0x5f9a86, 0x8fc4b0], bloom: [null, 0xffffff], grassH: .18, fern: 0x7fb8a4, vine: 0x8cc0ae },
    dusk: { zenith: 0x23285c, horizon: 0x7ea2e0, ground: 0x5d6ba0, sun: 0xb8a8ff, sunI: 2.5, fog: 0x8a9ad0, cloud: 0xb8c4f0, shade: 0x4c5796, el: 24, az: 50, env: 1.34, exp: 1.08, stars: 1 }, dawn: { zenith: 0x2a7cd0, horizon: 0xb8e0fa, ground: 0xb8cfe4, sun: 0xfff0dc, sunI: 4.3, fog: 0xd2e6f4, cloud: 0xffffff, shade: 0x9ab8dc, el: 42, az: 42, env: 1.21, exp: .92, stars: 0 },
    grade: { sat: 1.14, tint: [.99, 1, 1.02], lift: [.003, .006, .014] } },
  { // Sunken Court
    a: 0xff9414, b: 0x10b8b0, grass: [0x8a8a3a, 0xa89a48, 0xc0a860], rock: 0xffd2a8, moss: .28, hill: 4, depth: 13, terrace: 1, part: 'dust', partCol: [0xffd9a0, 0xffb060, 0xfff0d0],
    flora: { kinds: ['frangipani', 'banyan'], trees: .10, grass: [0x90963c, 0xc8b45c], grassK: .7, ferns: .4, shrubs: .7, bloom: [0xffa52a, 0xff7a1a, 0xfff0d8], grassH: .24, vine: 0x7f9a3c },
    dusk: { zenith: 0x4a5a9c, horizon: 0xf6bc94, ground: 0x9a8aa4, sun: 0xffb070, sunI: 3.4, fog: 0xb8a4b0, cloud: 0xffd4b0, shade: 0x7c6a98, el: 20, az: -50, env: 1.26, exp: 1.0, stars: .4 }, dawn: { zenith: 0x2f86c8, horizon: 0xc4dcea, ground: 0xc8c8c0, sun: 0xffe2a4, sunI: 4.6, fog: 0xbcd0dc, cloud: 0xfff2dc, shade: 0xb0a4ac, el: 36, az: -44, env: 1.08, exp: .95, stars: 0 },
    grade: { sat: 1.12, tint: [1.015, 1, .975], lift: [.008, .003, .008] } },
  { // Breathing Grove
    a: 0x2fe08a, b: 0xff8cc0, grass: [0x4f9a40, 0x74b548, 0xa0c860], rock: 0xc4d2b8, moss: .95, hill: 6, depth: 14, terrace: .3, part: 'pollen', partCol: [0xffe9a0, 0xc8ffb0, 0xffc4dc],
    flora: { kinds: ['willow', 'cherry', 'willow'], trees: .17, grass: [0x55a040, 0xb4d860], grassK: 1.25, ferns: 2, shrubs: 1.2, bloom: [0xff9ac8, 0xfff0b0, 0xc8a0ff], grassH: .34, fern: 0x55a84a, vine: 0x7cc050 },
    dusk: { zenith: 0x2a5c90, horizon: 0xe4dca0, ground: 0x6f9a88, sun: 0xffd070, sunI: 2.9, fog: 0x92bcb4, cloud: 0xf0ecc4, shade: 0x5a86a0, el: 22, az: -62, env: 1.34, exp: 1.02, stars: .3 }, dawn: { zenith: 0x2a88b8, horizon: 0xb8e4ea, ground: 0xb8d4b4, sun: 0xfff0b4, sunI: 4.4, fog: 0xb4dcd4, cloud: 0xffffff, shade: 0x9cc4b8, el: 38, az: -52, env: 1.12, exp: .96, stars: 0 },
    grade: { sat: 1.08, tint: [1, 1.015, .97], lift: [.002, .008, .006] } },
  { // Folded City
    a: 0xff2f4c, b: 0x2f7cff, grass: [0x8a94b0, 0xa8b0c8, 0xc0c4d8], rock: 0xb8bcd8, moss: .1, hill: 3, depth: 15, terrace: 1, part: 'snow', partCol: [0xffffff, 0xc8d4ff, 0xffc8d4],
    flora: { kinds: ['ghost'], trees: .10, grass: [0x8f9cc0, 0xd8def0], grassK: .6, ferns: .3, shrubs: .3, vines: .5, shrub: [0x7a86b0, 0xa8b4d8], bloom: [0xffffff, 0xff8aa0], grassH: .2, fern: 0x8a98c4, vine: 0x9aa8d0 },
    dusk: { zenith: 0x232a68, horizon: 0xb484b8, ground: 0x4c4a80, sun: 0xff9ab0, sunI: 2.7, fog: 0x7c7cb8, cloud: 0xc0a0d0, shade: 0x40407c, el: 21, az: 56, env: 1.34, exp: 1.1, stars: 1 }, dawn: { zenith: 0x3a68c4, horizon: 0xc4d0f4, ground: 0xb8c0dc, sun: 0xffeed8, sunI: 4.1, fog: 0xbcc4ec, cloud: 0xffffff, shade: 0xa0acd4, el: 36, az: 46, env: 1.18, exp: .96, stars: .15 },
    grade: { sat: 1.1, tint: [1.0, 1, 1.015], lift: [.006, .003, .016] } },
];
