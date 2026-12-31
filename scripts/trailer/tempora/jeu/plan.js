/* La pub de TEMPORA! : un mix du jeu posé sur une seule musique, à 140 BPM. Tout est compté en temps (quatre par mesure).
   [premier temps, durée, stage, [[temps, figure, 'rate'?], …], options]. Un temps négatif : la phrase a commencé avant la coupe, et le geste tombe dessus.
   toi : l'étiquette YOU (99 : jamais). gene : [n° du gêneur du stage, premier temps, dernier temps, force, 'calme'?]. hud : verdicts et série à l'écran. duo : 'ensemble' ou 'contre'. */
(function (W) {
  W.PLAN = {
    bpm: 140, mesures: 28, fin: 108, reste: 3.2,
    segs: [
      /* BAM, et trois ratés */
      [16, 2.5, 'dino', [[-1.6, 'echine', 'rate']], { toi: 99, hud: 'rate' }],
      [18.5, 2.5, 'opera', [[-3, 'rebond', 'rate']], { toi: 99, hud: 'rate' }],
      [21, 3, 'coucou', [[-1.5, 'dingdong', 'rate']], { toi: 99, hud: 'rate' }],
      /* les plus beaux */
      [24, 2, 'bollywood', [[-2, 'rangee']], { toi: 99 }],
      [26, 2, 'the', [[-2.25, 'gourmand']], { toi: 99 }],
      [28, 2, 'yourte', [[-2, 'saute']], { toi: 99 }],
      [30, 2, 'momies', [[-2.5, 'pifpaf']], { toi: 99 }],
      [32, 2, 'curling', [[-2.5, 'famille']], { toi: 99 }],
      [34, 6, 'mur', []],
      /* complètement normal */
      [40, 4, 'toilettes', [[0, 'refrain']], { toi: 0.2 }],
      [44, 4, 'sumo', [[0, 'rangee']], { toi: 99, gene: [2, -1, 6, 2] }],
      /* la folie */
      [48, 2, 'tampon', [[-2, 'presse']], { hud: 1, toi: 99, gene: [0, -1.4, 4, 2] }],
      [50, 3, 'visio', [[-1, 'oui'], [0.6, 'vanne']], { hud: 1, toi: 99, gene: [0, -0.8, 9, 1] }],
      [53, 2, 'marmottes', [[-1.5, 'oumpa']], { hud: 1, toi: 99, gene: [0, -1.5, 4, 2] }],
      [55, 2, 'bollywood', [[-2, 'rangee']], { hud: 1, toi: 99, gene: [1, -1.6, 5, 2] }],
      [57, 2, 'serpent', [[-2, 'grappe']], { hud: 1, toi: 99, gene: [0, -2.5, 4, 2] }],
      [59, 3, 'bebe', [[-2.5, 'hichic']], { hud: 1, toi: 99, gene: [1, -1.4, 8, 2, 'calme'] }],
      [62, 2, 'muscu', [[-2, 'biceps']], { hud: 1, toi: 99, gene: [1, -1.6, 5, 2, 'calme'] }],
      [64, 2, 'yourte', [[-2, 'tagada']], { hud: 1, toi: 99, gene: [0, -2, 6, 1, 'calme'] }],
      [66, 1, 'macaques', [[-1, 'trous']], { hud: 1, toi: 99, gene: [1, -2, 4, 2] }],
      [67, 1, 'metro', [[-1, 'un']], { hud: 1, toi: 99, gene: [2, -2.5, 4, 2] }],
      [68, 1, 'flamenco', [[-3, 'taconeo']], { hud: 1, toi: 99, gene: [2, -3, 4, 2] }],
      [69, 1, 'ascenseur', [[-3, 'arret']], { hud: 1, toi: 99, gene: [2, -2.5, 4, 2] }],
      [70, 2, 'toilettes', [[-1.5, 'refrain']], { hud: 1, toi: 99, gene: [1, -0.3, 6, 2, 'calme'] }],
      /* à deux */
      [72, 8, 'mochi', [[0, 'petrit'], [4, 'petrit']], { duo: 'ensemble', nom: 'BESTIE', toi: 99 }],
      [80, 12, 'visio', [[0, 'oui'], [3, 'vanne'], [6, 'oui']], { duo: 'contre', nom: 'EX-BESTIE', toi: 99, gene: [0, 6.2, 16, 2] }],
    ],
  };
  W.segmentsDuPlan = (TP) => W.PLAN.segs.filter((x) => TP.jeux[x[2]]).map(([b0, d, id, cues, o = {}], n) => {
    const jeu = TP.jeux[id];
    const b1 = b0 + d;
    return { n: n + 1, jeu, b0, b1, decor: o.decor ?? null, o, cues: cues.map(([b, type, rate]) => {
      const def = TP.definit(jeu, { type, arg: null });
      return { b: b0 + b, type, arg: null, def, rate: !!rate, coups: TP.gestes(def, b0 + b).filter((k) => k.b < b1 - 0.01) };
    }) };
  });
  /* la voix : [prise, début dans la prise, fin, instant du film] */
  const t = (b) => (b * 60) / W.PLAN.bpm;
  W.PLAN.voix = [
    ['liam', 0, 2.8, 0.72], ['liam', 3.2, 4.5, 4.0], ['liam', 4.85, 6.55, t(16) + 0.5],
    ['liam', 6.85, 8.32, t(34) + 0.02], ['liam', 8.45, 9.3, t(40) + 0.05], ['liam', 9.35, 10.95, t(44) + 0.02],
    ['liam', 11.25, 12.45, t(72) + 0.25], ['liam', 12.5, 13.78, t(80) + 0.05], ['liam', 13.8, 15.68, t(80) + 1.42],
    ['titre', 0.02, 1.2, t(92) - 0.06], ['titre', 1.42, 2.34, t(92) + 1.05], ['titre', 2.62, 4.62, t(92) + 1.95],
    ['appuie', 0.05, 2.0, t(108) - 2.12],
  ];
})(typeof window === 'undefined' ? globalThis : window);
