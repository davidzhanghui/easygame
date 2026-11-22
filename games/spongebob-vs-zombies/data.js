/* 海绵宝宝大战僵尸 · 比奇堡保卫战 — 数值与关卡数据 */
(function () {
  'use strict';

  var DEFENDERS = [
    { id: 'krabs',      cost: 50,  cd: 7.5, hp: 300,  cat: 'sun' },
    { id: 'spongebob',  cost: 100, cd: 7.5, hp: 300,  cat: 'shoot' },
    { id: 'icesponge',  cost: 175, cd: 7.5, hp: 300,  cat: 'shoot' },
    { id: 'chefsponge', cost: 200, cd: 7.5, hp: 300,  cat: 'shoot' },
    { id: 'sandy',      cost: 300, cd: 8.0, hp: 320,  cat: 'shoot' },
    { id: 'patrick',    cost: 50,  cd: 20,  hp: 3800, cat: 'wall' },
    { id: 'squidward',  cost: 150, cd: 9.0, hp: 300,  cat: 'pierce' },
    { id: 'gary',       cost: 100, cd: 18,  hp: 300,  cat: 'ground' },
    { id: 'rockmine',   cost: 25,  cd: 20,  hp: 300,  cat: 'trap' },
    { id: 'jellybomb',  cost: 150, cd: 30,  hp: 9999, cat: 'bomb' },
    { id: 'larry',      cost: 150, cd: 18,  hp: 900,  cat: 'melee' },
    { id: 'grill',      cost: 175, cd: 20,  hp: 320,  cat: 'buff' }
  ];

  var DEF_MAP = {};
  for (var i = 0; i < DEFENDERS.length; i++) DEF_MAP[DEFENDERS[i].id] = DEFENDERS[i];

  var ZOMBIES = {
    seaweed:   { hp: 200,  speed: 13.5, scale: 1.0,  armor: 0,    armorType: null },
    conch:     { hp: 200,  speed: 13.5, scale: 1.0,  armor: 360,  armorType: 'conch' },
    chumbuck:  { hp: 200,  speed: 13.0, scale: 1.04, armor: 1050, armorType: 'bucket' },
    surfer:    { hp: 320,  speed: 13.5, scale: 1.0,  run: 42,     vault: true },
    paperfish: { hp: 200,  speed: 12.5, scale: 1.0,  armor: 160,  armorType: 'paper', rageSpeed: 34 },
    chumdoor:  { hp: 200,  speed: 12.5, scale: 1.02, armor: 1050, armorType: 'door' },
    bruiser:   { hp: 220,  speed: 25.0, scale: 1.08, armor: 1350, armorType: 'helmet' },
    mech:      { hp: 3000, speed: 8.5,  scale: 1.65, giant: true, throwImp: true },
    chumimp:   { hp: 250,  speed: 30.0, scale: 0.72 }
  };

  var Z_COST = {
    seaweed: 1, conch: 1.5, surfer: 1.7, paperfish: 1.6,
    chumbuck: 2.3, chumdoor: 2.4, bruiser: 2.8, mech: 11, chumimp: 0.7
  };

  var DIFF = {
    casual: { hp: 0.80, speed: 0.90, energy: 1.15, startEnergy: 200, label: 'diffCasual' },
    normal: { hp: 1.00, speed: 1.00, energy: 1.00, startEnergy: 150, label: 'diffNormal' },
    hard:   { hp: 1.18, speed: 1.06, energy: 0.92, startEnergy: 125, label: 'diffHard' }
  };

  var LEVELS = [
    {
      id: 1, key: 'lv1', scene: 'krusty', skyEnergy: [7.5, 11.5], waves: 10, huge: [5, 10],
      pool: ['seaweed', 'conch', 'surfer'],
      table: [
        [['seaweed', 3]],
        [['seaweed', 4], ['conch', 1]],
        [['seaweed', 4], ['conch', 2]],
        [['seaweed', 4], ['conch', 2], ['surfer', 1]],
        [['seaweed', 6], ['conch', 3], ['surfer', 2]],
        [['seaweed', 4], ['conch', 3], ['surfer', 2]],
        [['seaweed', 5], ['conch', 3], ['surfer', 3]],
        [['seaweed', 5], ['conch', 4], ['surfer', 3], ['chumbuck', 1]],
        [['seaweed', 6], ['conch', 4], ['surfer', 3], ['chumbuck', 2]],
        [['seaweed', 8], ['conch', 5], ['surfer', 4], ['chumbuck', 3]]
      ]
    },
    {
      id: 2, key: 'lv2', scene: 'jelly', skyEnergy: [8.5, 12.5], waves: 12, huge: [6, 12],
      pool: ['seaweed', 'conch', 'surfer', 'chumbuck', 'paperfish', 'chumdoor'],
      table: [
        [['seaweed', 3]],
        [['seaweed', 4], ['conch', 2]],
        [['seaweed', 4], ['conch', 2], ['paperfish', 1]],
        [['seaweed', 4], ['conch', 3], ['surfer', 1], ['paperfish', 1]],
        [['seaweed', 5], ['conch', 3], ['chumbuck', 1], ['chumdoor', 1]],
        [['seaweed', 7], ['conch', 4], ['chumbuck', 2], ['paperfish', 2], ['chumdoor', 2], ['surfer', 2]],
        [['seaweed', 5], ['conch', 4], ['chumbuck', 2], ['paperfish', 2]],
        [['seaweed', 5], ['conch', 4], ['chumdoor', 2], ['surfer', 2]],
        [['seaweed', 6], ['conch', 4], ['chumbuck', 3], ['paperfish', 2]],
        [['seaweed', 6], ['conch', 5], ['chumbuck', 3], ['chumdoor', 2], ['surfer', 3]],
        [['seaweed', 7], ['conch', 5], ['chumbuck', 3], ['chumdoor', 3], ['paperfish', 3]],
        [['seaweed', 9], ['conch', 6], ['chumbuck', 4], ['chumdoor', 3], ['paperfish', 3], ['surfer', 4]]
      ]
    },
    {
      id: 3, key: 'lv3', scene: 'sunset', skyEnergy: [10.0, 14.0], waves: 12, huge: [6, 12],
      pool: ['seaweed', 'conch', 'surfer', 'chumbuck', 'paperfish', 'chumdoor', 'bruiser'],
      table: [
        [['seaweed', 3]],
        [['seaweed', 4], ['conch', 2]],
        [['seaweed', 4], ['conch', 2], ['surfer', 2]],
        [['seaweed', 4], ['conch', 3], ['bruiser', 1]],
        [['seaweed', 5], ['conch', 3], ['chumbuck', 2], ['paperfish', 1]],
        [['seaweed', 7], ['conch', 4], ['chumbuck', 2], ['chumdoor', 2], ['bruiser', 2], ['surfer', 3]],
        [['seaweed', 5], ['conch', 4], ['chumbuck', 3], ['paperfish', 2]],
        [['seaweed', 5], ['conch', 4], ['chumdoor', 3], ['bruiser', 2]],
        [['seaweed', 6], ['conch', 5], ['chumbuck', 3], ['surfer', 3], ['paperfish', 2]],
        [['seaweed', 7], ['conch', 5], ['chumbuck', 3], ['chumdoor', 3], ['bruiser', 2]],
        [['seaweed', 7], ['conch', 6], ['chumbuck', 4], ['chumdoor', 3], ['bruiser', 3], ['surfer', 4]],
        [['seaweed', 10], ['conch', 7], ['chumbuck', 5], ['chumdoor', 4], ['bruiser', 4], ['surfer', 4]]
      ]
    },
    {
      id: 4, key: 'lv4', scene: 'abyss', skyEnergy: [14.5, 20.0], waves: 12, huge: [6, 12],
      reefs: 3,
      pool: ['seaweed', 'conch', 'surfer', 'chumbuck', 'paperfish', 'chumdoor', 'bruiser'],
      table: [
        [['seaweed', 3]],
        [['seaweed', 4], ['conch', 2]],
        [['seaweed', 4], ['conch', 2], ['paperfish', 2]],
        [['seaweed', 5], ['conch', 3], ['surfer', 2]],
        [['seaweed', 5], ['conch', 3], ['chumbuck', 2], ['chumdoor', 1]],
        [['seaweed', 8], ['conch', 5], ['chumbuck', 3], ['chumdoor', 2], ['bruiser', 2], ['paperfish', 3]],
        [['seaweed', 5], ['conch', 4], ['chumbuck', 3], ['paperfish', 2]],
        [['seaweed', 6], ['conch', 4], ['chumdoor', 3], ['bruiser', 2], ['surfer', 3]],
        [['seaweed', 6], ['conch', 5], ['chumbuck', 4], ['paperfish', 3]],
        [['seaweed', 6], ['conch', 4], ['chumbuck', 3], ['chumdoor', 3], ['bruiser', 2]],
        [['seaweed', 7], ['conch', 5], ['chumbuck', 4], ['chumdoor', 3], ['bruiser', 3], ['surfer', 3]],
        [['seaweed', 9], ['conch', 7], ['chumbuck', 5], ['chumdoor', 3], ['bruiser', 4], ['paperfish', 3]]
      ]
    },
    {
      id: 5, key: 'lv5', scene: 'dutchman', skyEnergy: [12.5, 17.5], waves: 14, huge: [5, 10, 14],
      reefs: 2,
      pool: ['seaweed', 'conch', 'surfer', 'chumbuck', 'paperfish', 'chumdoor', 'bruiser', 'mech'],
      table: [
        [['seaweed', 4]],
        [['seaweed', 4], ['conch', 2]],
        [['seaweed', 5], ['conch', 2], ['surfer', 2]],
        [['seaweed', 5], ['conch', 3], ['paperfish', 2], ['chumdoor', 1]],
        [['seaweed', 7], ['conch', 4], ['chumbuck', 2], ['surfer', 2], ['bruiser', 1]],
        [['seaweed', 5], ['conch', 4], ['chumbuck', 2], ['chumdoor', 2]],
        [['seaweed', 6], ['conch', 4], ['bruiser', 2], ['paperfish', 2]],
        [['seaweed', 6], ['conch', 5], ['chumbuck', 3], ['surfer', 3]],
        [['seaweed', 6], ['conch', 5], ['chumdoor', 3], ['bruiser', 2], ['mech', 1]],
        [['seaweed', 9], ['conch', 6], ['chumbuck', 4], ['chumdoor', 3], ['bruiser', 3], ['mech', 1]],
        [['seaweed', 7], ['conch', 5], ['chumbuck', 3], ['paperfish', 3]],
        [['seaweed', 7], ['conch', 6], ['chumdoor', 4], ['bruiser', 3], ['surfer', 3]],
        [['seaweed', 8], ['conch', 6], ['chumbuck', 4], ['bruiser', 3], ['mech', 1]],
        [['seaweed', 10], ['conch', 8], ['chumbuck', 5], ['chumdoor', 4], ['bruiser', 4], ['mech', 2]]
      ]
    },
    {
      id: 6, key: 'lv6', scene: 'lagoon', skyEnergy: [10, 14], waves: 12, huge: [6, 12],
      pool: ['seaweed', 'conch', 'surfer', 'paperfish', 'chumbuck', 'chumdoor', 'bruiser'],
      table: [
        [['seaweed', 4]],
        [['seaweed', 4], ['conch', 2]],
        [['seaweed', 4], ['conch', 2], ['surfer', 2]],
        [['seaweed', 5], ['conch', 3], ['paperfish', 2]],
        [['seaweed', 5], ['conch', 3], ['chumbuck', 2], ['bruiser', 1]],
        [['seaweed', 8], ['conch', 5], ['chumbuck', 3], ['chumdoor', 2], ['bruiser', 2], ['surfer', 3]],
        [['seaweed', 6], ['conch', 4], ['chumbuck', 3], ['paperfish', 3]],
        [['seaweed', 6], ['conch', 5], ['chumdoor', 3], ['bruiser', 2]],
        [['seaweed', 7], ['conch', 5], ['chumbuck', 3], ['surfer', 4], ['paperfish', 2]],
        [['seaweed', 7], ['conch', 6], ['chumbuck', 4], ['chumdoor', 3], ['bruiser', 3]],
        [['seaweed', 8], ['conch', 6], ['chumbuck', 4], ['chumdoor', 3], ['bruiser', 3], ['surfer', 4]],
        [['seaweed', 11], ['conch', 8], ['chumbuck', 5], ['chumdoor', 4], ['bruiser', 5], ['surfer', 4]]
      ]
    },
    {
      id: 7, key: 'lv7', scene: 'kelp', skyEnergy: [11, 15], waves: 12, huge: [6, 12],
      reefs: 2,
      pool: ['seaweed', 'conch', 'paperfish', 'surfer', 'chumbuck', 'chumdoor', 'bruiser'],
      table: [
        [['seaweed', 4], ['conch', 1]],
        [['seaweed', 4], ['conch', 2], ['paperfish', 1]],
        [['seaweed', 5], ['conch', 2], ['surfer', 2]],
        [['seaweed', 5], ['conch', 3], ['chumbuck', 2]],
        [['seaweed', 6], ['conch', 3], ['chumdoor', 2], ['bruiser', 1]],
        [['seaweed', 9], ['conch', 5], ['chumbuck', 3], ['chumdoor', 3], ['bruiser', 3], ['paperfish', 3]],
        [['seaweed', 6], ['conch', 5], ['chumbuck', 3], ['surfer', 3]],
        [['seaweed', 7], ['conch', 5], ['chumdoor', 3], ['bruiser', 3]],
        [['seaweed', 7], ['conch', 6], ['chumbuck', 4], ['paperfish', 3]],
        [['seaweed', 8], ['conch', 6], ['chumbuck', 4], ['chumdoor', 3], ['bruiser', 3]],
        [['seaweed', 8], ['conch', 7], ['chumbuck', 5], ['chumdoor', 4], ['bruiser', 4], ['surfer', 4]],
        [['seaweed', 12], ['conch', 8], ['chumbuck', 6], ['chumdoor', 4], ['bruiser', 5], ['paperfish', 4]]
      ]
    },
    {
      id: 8, key: 'lv8', scene: 'glove', skyEnergy: [11, 15], waves: 13, huge: [6, 13],
      pool: ['seaweed', 'conch', 'surfer', 'paperfish', 'chumbuck', 'chumdoor', 'bruiser', 'mech'],
      table: [
        [['seaweed', 4], ['conch', 2]],
        [['seaweed', 5], ['conch', 2], ['surfer', 2]],
        [['seaweed', 5], ['conch', 3], ['paperfish', 2]],
        [['seaweed', 6], ['conch', 3], ['chumbuck', 2]],
        [['seaweed', 6], ['conch', 4], ['chumdoor', 2], ['bruiser', 2]],
        [['seaweed', 9], ['conch', 6], ['chumbuck', 3], ['chumdoor', 3], ['bruiser', 3], ['surfer', 3]],
        [['seaweed', 6], ['conch', 5], ['chumbuck', 3], ['paperfish', 3]],
        [['seaweed', 7], ['conch', 5], ['chumdoor', 3], ['bruiser', 3]],
        [['seaweed', 7], ['conch', 6], ['chumbuck', 4], ['surfer', 4]],
        [['seaweed', 8], ['conch', 6], ['chumbuck', 4], ['bruiser', 3], ['mech', 1]],
        [['seaweed', 8], ['conch', 7], ['chumdoor', 4], ['bruiser', 4]],
        [['seaweed', 9], ['conch', 7], ['chumbuck', 5], ['chumdoor', 4], ['paperfish', 4]],
        [['seaweed', 12], ['conch', 9], ['chumbuck', 6], ['chumdoor', 4], ['bruiser', 5], ['mech', 1]]
      ]
    },
    {
      id: 9, key: 'lv9', scene: 'chumbucket', skyEnergy: [12, 16], waves: 13, huge: [5, 10, 13],
      reefs: 2,
      pool: ['seaweed', 'conch', 'chumbuck', 'chumdoor', 'paperfish', 'bruiser', 'surfer', 'mech'],
      table: [
        [['seaweed', 4], ['conch', 2]],
        [['seaweed', 5], ['conch', 3]],
        [['seaweed', 5], ['conch', 3], ['chumbuck', 2]],
        [['seaweed', 6], ['conch', 3], ['chumdoor', 2], ['paperfish', 2]],
        [['seaweed', 9], ['conch', 5], ['chumbuck', 3], ['chumdoor', 2], ['bruiser', 2]],
        [['seaweed', 6], ['conch', 4], ['chumbuck', 3], ['surfer', 3]],
        [['seaweed', 7], ['conch', 5], ['chumdoor', 3], ['bruiser', 2]],
        [['seaweed', 7], ['conch', 5], ['chumbuck', 4], ['paperfish', 3]],
        [['seaweed', 8], ['conch', 6], ['chumbuck', 4], ['bruiser', 3], ['mech', 1]],
        [['seaweed', 11], ['conch', 7], ['chumbuck', 5], ['chumdoor', 4], ['bruiser', 4], ['mech', 1]],
        [['seaweed', 8], ['conch', 6], ['chumbuck', 4], ['chumdoor', 4], ['surfer', 4]],
        [['seaweed', 9], ['conch', 7], ['chumbuck', 5], ['bruiser', 4], ['paperfish', 4]],
        [['seaweed', 12], ['conch', 9], ['chumbuck', 6], ['chumdoor', 5], ['bruiser', 5], ['mech', 2]]
      ]
    },
    {
      id: 10, key: 'lv10', scene: 'trench', skyEnergy: [15, 20], waves: 14, huge: [5, 10, 14],
      reefs: 3,
      pool: ['seaweed', 'conch', 'paperfish', 'surfer', 'chumbuck', 'chumdoor', 'bruiser', 'mech'],
      table: [
        [['seaweed', 4], ['conch', 2]],
        [['seaweed', 5], ['conch', 3], ['paperfish', 1]],
        [['seaweed', 6], ['conch', 3], ['surfer', 2]],
        [['seaweed', 6], ['conch', 4], ['chumbuck', 2], ['chumdoor', 1]],
        [['seaweed', 9], ['conch', 5], ['chumbuck', 3], ['chumdoor', 3], ['bruiser', 2]],
        [['seaweed', 6], ['conch', 5], ['chumbuck', 3], ['paperfish', 3]],
        [['seaweed', 7], ['conch', 5], ['chumdoor', 3], ['bruiser', 3]],
        [['seaweed', 7], ['conch', 6], ['chumbuck', 4], ['surfer', 4]],
        [['seaweed', 8], ['conch', 6], ['chumbuck', 4], ['bruiser', 3], ['mech', 1]],
        [['seaweed', 11], ['conch', 8], ['chumbuck', 5], ['chumdoor', 4], ['bruiser', 4], ['mech', 1]],
        [['seaweed', 8], ['conch', 6], ['chumbuck', 5], ['paperfish', 4]],
        [['seaweed', 9], ['conch', 7], ['chumdoor', 5], ['bruiser', 4], ['surfer', 4]],
        [['seaweed', 9], ['conch', 7], ['chumbuck', 5], ['bruiser', 4], ['mech', 1]],
        [['seaweed', 13], ['conch', 9], ['chumbuck', 6], ['chumdoor', 5], ['bruiser', 6], ['mech', 2]]
      ]
    },
    {
      id: 11, key: 'lv11', scene: 'volcano', skyEnergy: [13, 18], waves: 14, huge: [5, 10, 14],
      reefs: 2,
      pool: ['seaweed', 'conch', 'surfer', 'paperfish', 'chumbuck', 'bruiser', 'chumdoor', 'mech'],
      table: [
        [['seaweed', 5], ['conch', 2]],
        [['seaweed', 5], ['conch', 3], ['surfer', 2]],
        [['seaweed', 6], ['conch', 3], ['paperfish', 2], ['chumbuck', 1]],
        [['seaweed', 6], ['conch', 4], ['chumbuck', 2], ['bruiser', 1]],
        [['seaweed', 10], ['conch', 6], ['chumbuck', 3], ['chumdoor', 3], ['bruiser', 3]],
        [['seaweed', 7], ['conch', 5], ['chumbuck', 3], ['surfer', 3]],
        [['seaweed', 7], ['conch', 5], ['chumdoor', 4], ['bruiser', 3]],
        [['seaweed', 8], ['conch', 6], ['chumbuck', 4], ['paperfish', 4], ['mech', 1]],
        [['seaweed', 8], ['conch', 6], ['chumbuck', 5], ['bruiser', 4]],
        [['seaweed', 12], ['conch', 8], ['chumbuck', 5], ['chumdoor', 5], ['bruiser', 5], ['mech', 2]],
        [['seaweed', 8], ['conch', 7], ['chumbuck', 5], ['surfer', 5]],
        [['seaweed', 9], ['conch', 7], ['chumdoor', 5], ['bruiser', 5], ['mech', 1]],
        [['seaweed', 10], ['conch', 8], ['chumbuck', 6], ['paperfish', 4], ['bruiser', 4]],
        [['seaweed', 14], ['conch', 10], ['chumbuck', 7], ['chumdoor', 5], ['bruiser', 6], ['mech', 2]]
      ]
    },
    {
      id: 12, key: 'lv12', scene: 'finale', skyEnergy: [13, 18], waves: 16, huge: [5, 10, 15, 16],
      reefs: 2,
      pool: ['seaweed', 'conch', 'surfer', 'paperfish', 'chumbuck', 'chumdoor', 'bruiser', 'mech'],
      table: [
        [['seaweed', 5], ['conch', 2]],
        [['seaweed', 6], ['conch', 3], ['surfer', 2]],
        [['seaweed', 6], ['conch', 4], ['paperfish', 2], ['chumbuck', 1]],
        [['seaweed', 7], ['conch', 4], ['chumbuck', 2], ['chumdoor', 2]],
        [['seaweed', 10], ['conch', 6], ['chumbuck', 3], ['chumdoor', 3], ['bruiser', 3], ['mech', 1]],
        [['seaweed', 7], ['conch', 5], ['chumbuck', 3], ['surfer', 4]],
        [['seaweed', 8], ['conch', 5], ['chumdoor', 4], ['bruiser', 3]],
        [['seaweed', 8], ['conch', 6], ['chumbuck', 4], ['paperfish', 4]],
        [['seaweed', 9], ['conch', 6], ['chumbuck', 5], ['bruiser', 4], ['mech', 1]],
        [['seaweed', 12], ['conch', 8], ['chumbuck', 5], ['chumdoor', 5], ['bruiser', 5], ['mech', 2]],
        [['seaweed', 9], ['conch', 7], ['chumbuck', 5], ['surfer', 5]],
        [['seaweed', 10], ['conch', 7], ['chumdoor', 5], ['bruiser', 5], ['mech', 1]],
        [['seaweed', 10], ['conch', 8], ['chumbuck', 6], ['paperfish', 5], ['bruiser', 4]],
        [['seaweed', 11], ['conch', 8], ['chumbuck', 6], ['chumdoor', 5], ['mech', 2]],
        [['seaweed', 14], ['conch', 10], ['chumbuck', 7], ['chumdoor', 6], ['bruiser', 6], ['mech', 2]],
        [['seaweed', 16], ['conch', 12], ['chumbuck', 8], ['chumdoor', 6], ['bruiser', 7], ['mech', 3]]
      ]
    }
  ];

  var DEFAULT_DECK = [
    'krabs', 'spongebob', 'icesponge', 'chefsponge', 'patrick',
    'squidward', 'gary', 'rockmine', 'jellybomb'
  ];

  function genEndlessWave(wave) {
    var huge = wave % 5 === 0;
    var budget = (4.5 + wave * 2.15 + Math.pow(wave, 1.18) * 0.45) * (huge ? 1.55 : 1);
    var pool = ['seaweed', 'conch'];
    if (wave >= 2) pool.push('surfer', 'paperfish');
    if (wave >= 4) pool.push('chumbuck', 'chumdoor');
    if (wave >= 6) pool.push('bruiser');
    if (wave >= 8) pool.push('mech');

    var counts = {};
    var guard = 0;
    while (budget >= 1 && guard < 120) {
      guard++;
      var type = pool[Math.floor(Math.random() * pool.length)];
      if (type === 'mech' && (counts.mech || 0) >= Math.max(1, Math.floor(wave / 6))) {
        type = 'bruiser';
      }
      var c = Z_COST[type] || 1;
      if (c <= budget + 0.5) {
        counts[type] = (counts[type] || 0) + 1;
        budget -= c;
      } else {
        counts.seaweed = (counts.seaweed || 0) + 1;
        budget -= 1;
      }
    }
    var list = [];
    for (var k in counts) {
      if (Object.prototype.hasOwnProperty.call(counts, k)) list.push([k, counts[k]]);
    }
    return { list: list, huge: huge };
  }

  window.SBZ_DATA = {
    DEFENDERS: DEFENDERS,
    DEF_MAP: DEF_MAP,
    ZOMBIES: ZOMBIES,
    Z_COST: Z_COST,
    DIFF: DIFF,
    LEVELS: LEVELS,
    DEFAULT_DECK: DEFAULT_DECK,
    genEndlessWave: genEndlessWave
  };
})();
