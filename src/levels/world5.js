import { Level } from './builder.js';
export const world5 = [
  () => new Level({ id: 'gravity', name: 'The Gravity Wheel', goalType: 'fold' })
    .dev('g', { n: 4 })
    .begin(0, 0, 2)
    .map(0, -2, -3, ['#####', '#####', '#####', '#####', '#####', '#####']).use('gravity', -2, 0, -3, 'g', { label: 'Turn gravity' })
    .cube('g', [0, -2.5, -6], 5, [
      ['.....', '.....', '..===', '..=..', '..a..'],
      ['.....', '.....', '=b=..', '..=..', '..=..'],
      ['=....', '=....', '=aa..', '..=..', '..=..'],
      ['..=..', '..b..', '..=..', '..a..', '..=..']])
    .map(0, 3, -7, ['###', '###', '###']).lantern(5, 0, -7)
    .map(0, -5, -7, ['###', '###', '###']).lantern(-5, 0, -5)
    .map(0, -2, -11, ['#####', '#####', '#####']).tile(0, 0, -12, { kind: 'ground', portal: true })
    .map(5, 13, -8, ['###', '###', '###', '###']).tile(14, 5, -4, { kind: 'ground', portal: true })
    .portal([0, 0, -12], [0, 1], [14, 5, -4], [0, -1])
    .map(5, 12, -7, ['a']).map(5, 10, -7, ['#a']).map(5, 10, -9, ['b', 'b']).map(5, 9, -12, ['###', '###', '###']).stairs(10, -13, 'N', 4, 5).map(7, 8, -21, ['#####', '#####', '#####', '#####', '#####']).finish(10, 7, -20)
    .map(5, 16, -7, ['bb##']).relic(19, 5, -7, 'A plumb line', 'The bob hangs sideways. It has never once been wrong.')
    .bell(-8, 0, 0)
    .add('fold', 10, 7, -25, { s: 1.5, hero: true }).add('impossible', -9, 0, -10, { s: 1 }).add('impossible', 8, 0, 2, { s: .8, ry: 90 }).add('floatstair', 6, 3, -14).add('floatstair', -7, 4, -3, { ry: 90 }).add('tree', -5, 0, 1, { kind: 'ghost' }).add('tree', 4, 0, -10, { kind: 'ghost' }).add('tree', 17, 5, -10, { kind: 'ghost' }).add('tree', 13, 7, -18, { kind: 'ghost' })
    .tip(0, 1, 2.6, 'Down is only a habit here. Turn the wheel and a wall becomes a road.'),

  () => new Level({ id: 'all-paths', name: 'All Paths', goalType: 'pagoda', final: true })
    .dev('sight').dev('g', { n: 4 })
    .begin(0, 0, 3)
    .map(0, -2, 0, ['#####', '#####', '#####', '#####']).use('sight', -2, 0, 0, 'sight', { set: 1, label: 'Look through the moon gate', yaw: 52, needs: ['sight', [0]] })
    .when('sight', [1], l => l.stairs(0, -1, 'N', 4, 0, { frag: 1 }))
    .map(2, -2, -8, ['#####', '#####', '#####', '#####']).lantern(2, 2, -5)
    .map(2, -6, -7, ['eeee']).bell(-4, 2, -11, { every: 3.2 }).map(2, -9, -8, ['###', '###', '###']).lantern(-9, 2, -8)
    .use('gravity', -9, 2, -6, 'g', { label: 'Turn gravity' }).use('gravity', -2, 2, -8, 'g', { label: 'Turn gravity', needs: ['g', [1, 2, 3]] })
    .cube('g', [0, -.5, -11], 5, [
      ['.....', '.....', '.....', '..b..', '..=..'],
      ['.....', '.....', '..=bb', '..a..', '..=..'],
      ['..=..', '..a..', '..=..', '..b..', '..=..'],
      ['==...', '.=...', '.aa..', '..b..', '..=..']])
    .map(2, 3, -12, ['###', '###', '###']).lantern(5, 2, -12).tile(5, 2, -10, { kind: 'ground', portal: true })
    .map(6, -12, -16, ['###', '###', '###']).tile(-11, 6, -13, { kind: 'ground', portal: true }).portal([5, 2, -10], [-1, 0], [-11, 6, -13], [0, -1]).relic(-12, 6, -16, 'Your own footprint', 'Facing the other way.')
    .map(2, -2, -16, ['#####', '#####', '#####']).stairs(0, -17, 'N', 3, 2).map(3.5, 0, -20, ['#']).stairs(0, -21, 'N', 5, 3.5).map(6, -3, -31, ['#######', '#######', '#######', '#######', '#######', '#######']).finish(0, 6, -29)
    .add('moongate', -2, 0, -1.6).add('pagoda', 0, 6, -36.5, { tiers: 9, s: 1.35, gold: true, hero: true }).add('impossible', 9, 0, 1, { s: 1 }).add('impossible', -9, 0, 0, { s: .8 }).add('floatstair', 7, 5, -18).add('floatstair', -7, 6, -20, { ry: 90 }).add('tree', 4, 0, 2, { kind: 'maple' }).add('tree', -5, 0, 3, { kind: 'ghost' }).add('tree', -5, 6, -30, { kind: 'cherry' }).add('tree', 5, 6, -29, { kind: 'maple' }).add('spire', 8, 2, -13, { h: 12 }).add('chhatri', 6, 6, -33, { s: 1.1 }).add('chhatri', -6, 6, -33, { s: 1.1 }).add('torii', 0, 6, -25.6)
    .tip(0, 1, 2.6, 'You have walked every road that leads here. One more, all at once.'),
];
