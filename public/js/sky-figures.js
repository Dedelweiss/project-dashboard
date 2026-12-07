// Constellation figures: one drawing per kind of project (a polar bear for a game about the ice pack…).
// A figure lives in a 100 × 100 box (y downwards): `paths` are broken lines given as flat x,y lists,
// `stars` are lone stars (an eye, an olive). `label` is its name in the settings form, `keywords` guess the figure from the project's name,
// description and tags; `aliases` are the names accepted by the `constellation:` key of project.yaml.

import { norm } from './util.js';

const octagon = (cx, cy, rx, ry = rx) => Array.from({ length: 9 }, (_, k) => [cx + rx * Math.cos(k * Math.PI / 4), cy + ry * Math.sin(k * Math.PI / 4)]).flat();

export const FIGURES = {
  tomato: { label: 'Tomate', aliases: ['tomate', 'pomodoro'], keywords: /pomodoro|pomo|minuteur/,
    paths: [octagon(50, 60, 34, 30), [50, 30, 37, 16], [50, 30, 50, 11], [50, 30, 63, 16]] },
  cocktail: { label: 'Verre à cocktail', aliases: ['verre', 'bar'], keywords: /\bbars?\b|cocktail|restaurant/,
    paths: [[14, 12, 86, 12, 50, 52, 14, 12], [50, 52, 50, 86], [30, 89, 50, 86, 70, 89], [62, 25, 79, 4]], stars: [[62, 25]] },
  bear: { label: 'Ours blanc', aliases: ['ours', 'ours blanc', 'ours polaire'], keywords: /banquise|arctique|\bours\b|polaire|\bglace/,
    paths: [[3, 57, 10, 50, 16, 42, 21, 36, 27, 40, 40, 28, 60, 30, 82, 36, 93, 48, 90, 64, 92, 83, 80, 83, 76, 66, 58, 69, 43, 69, 43, 83, 31, 83, 28, 65, 18, 63, 8, 63, 3, 57]], stars: [[14, 49]] },
  clap: { label: 'Clap de cinéma', aliases: ['clap', 'film', 'video'], keywords: /video|rushes|montage|\bfilm/,
    paths: [[10, 42, 90, 42, 90, 90, 10, 90, 10, 42], [10, 42, 7, 27, 87, 12, 90, 27, 10, 42], [30, 23, 36, 37], [56, 18, 62, 32]] },
  trophy: { label: 'Coupe', aliases: ['coupe', 'trophee'], keywords: /coupe du monde|\bparis\b|\bbets?\b|tournoi|football/,
    paths: [[28, 10, 72, 10, 68, 40, 56, 54, 56, 70, 70, 78, 70, 90, 30, 90, 30, 78, 44, 70, 44, 54, 32, 40, 28, 10], [28, 16, 14, 18, 16, 34, 31, 38], [72, 16, 86, 18, 84, 34, 69, 38]] },
  dumbbell: { label: 'Haltère', aliases: ['haltere', 'muscu'], keywords: /muscu|halter|fitness|seances/,
    paths: [[30, 50, 70, 50], [14, 30, 30, 30, 30, 70, 14, 70, 14, 30], [14, 40, 6, 40, 6, 60, 14, 60], [70, 30, 86, 30, 86, 70, 70, 70, 70, 30], [86, 40, 94, 40, 94, 60, 86, 60]] },
  stopwatch: { label: 'Chronomètre', aliases: ['chrono', 'chronometre'], keywords: /training|entrainement|chrono|\bsport/,
    paths: [octagon(50, 58, 32), [50, 26, 50, 12], [41, 12, 59, 12], [50, 58, 64, 42], [72.6, 35.4, 81, 27]] },
  pin: { label: 'Épingle de carte', aliases: ['epingle', 'lieu', 'carte'], keywords: /\blieux?\b|\bmap\b|busan|\bville|itineraire|voyage/,
    paths: [[50, 94, 28, 58, 22, 38, 30, 18, 50, 8, 70, 18, 78, 38, 72, 58, 50, 94], [50, 26, 61, 37, 50, 48, 39, 37, 50, 26]] },
  beer: { label: 'Chope de bière', aliases: ['biere', 'chope', 'pinte'], keywords: /bourr|\bbieres?\b|apero|brasserie/,
    paths: [[22, 24, 66, 24, 66, 90, 22, 90, 22, 24], [22, 24, 19, 13, 33, 6, 44, 13, 55, 5, 69, 13, 66, 24], [66, 36, 86, 40, 86, 70, 66, 76]], stars: [[36, 48], [50, 64], [40, 78]] },
  cat: { label: 'Chat', aliases: ['chat'], keywords: /pixel art|collectionner|\banima|\bchats?\b/,
    paths: [[22, 30, 20, 20, 24, 6, 32, 16, 42, 6, 44, 22, 48, 36, 66, 48, 76, 68, 78, 88, 40, 88, 38, 60, 30, 42, 22, 30], [78, 88, 92, 80, 94, 62]], stars: [[30, 24]] },
  magnifier: { label: 'Loupe', aliases: ['loupe'], keywords: /prospect|\baudit|commerces|\bseo\b|recherche/,
    paths: [octagon(40, 40, 28), [59.8, 59.8, 92, 92]] },
  telescope: { label: 'Télescope', aliases: ['telescope', 'lunette'], keywords: /dashboard|tableau de bord|suivre tous/,
    paths: [[12, 44, 70, 14, 78, 28, 20, 58, 12, 44], [46, 44, 28, 92], [46, 44, 48, 92], [46, 44, 68, 92]], stars: [[92, 5]] },
  palette: { label: 'Palette de peintre', aliases: ['palette', 'peinture'], keywords: /^art|\bart\b|galerie|peint|sanity|illustr/,
    paths: [[50, 10, 78, 18, 92, 40, 86, 62, 68, 66, 62, 78, 66, 90, 46, 92, 22, 82, 8, 58, 12, 32, 28, 16, 50, 10]], stars: [[34, 36], [54, 30], [72, 41], [30, 60]] },
  cube: { label: 'Cube 3D', aliases: ['cube', '3d'], keywords: /three\.js|\b3d\b|holograph|portfolio/,
    paths: [[50, 8, 86, 28, 86, 70, 50, 92, 14, 70, 14, 28, 50, 8], [50, 50, 50, 92], [50, 50, 14, 28], [50, 50, 86, 28]] },
  // No figure of its own: a symbol of the kind of project, then figures of the real sky.
  phone: { label: 'Téléphone', aliases: ['telephone'], keywords: /mobile|\bexpo\b|react native/,
    paths: [[28, 4, 72, 4, 72, 96, 28, 96, 28, 4]], stars: [[50, 86], [50, 14]] },
  window: { label: 'Fenêtre de navigateur', aliases: ['fenetre', 'site'], keywords: /\bweb\b|\bsite/,
    paths: [[4, 16, 96, 16, 96, 84, 4, 84, 4, 16], [4, 34, 96, 34]], stars: [[14, 25], [24, 25]] },
  dice: { label: 'Dé', aliases: ['de', 'jeu'], keywords: /\bjeux?\b|\bgame/,
    paths: [[10, 10, 90, 10, 90, 90, 10, 90, 10, 10]], stars: [[30, 30], [50, 50], [70, 70]] },
  nut: { label: 'Écrou', aliases: ['ecrou', 'outil'], keywords: /\boutils?\b|script|\bcli\b/,
    paths: [[50, 6, 88, 28, 88, 72, 50, 94, 12, 72, 12, 28, 50, 6]], stars: [[50, 50]] },
  cassiopeia: { label: 'Cassiopée', aliases: ['cassiopee'], paths: [[2, 24, 26, 78, 50, 38, 74, 84, 98, 28]] },
  dipper: { label: 'Grande Ourse', aliases: ['grande ourse'], paths: [[2, 22, 20, 32, 38, 46, 56, 56, 60, 86, 92, 88, 98, 58, 56, 56]] },
  lyra: { label: 'Lyre', aliases: ['lyre'], paths: [[50, 6, 38, 30, 30, 78, 62, 90, 70, 42, 38, 30]] },
};

const SKY = ['cassiopeia', 'dipper', 'lyra'];
const byAlias = Object.fromEntries(Object.entries(FIGURES).flatMap(([id, f]) => [[id, id], ...f.aliases.map(a => [a, id])]));

// Stable number from a project id (hex): the same project always gets the same place and the same sky figure.
export const seedOf = id => parseInt(String(id).slice(0, 8), 16) || 1;

// The figure of a project: the one asked in project.yaml, else guessed from its words, else one of the sky.
export function figureFor(p) {
  const asked = byAlias[norm(p.constellation)];
  if (asked) return asked;
  const words = norm([p.name, p.description, ...(p.tags ?? []), ...(p.stack ?? [])].join(' '));
  const guess = Object.entries(FIGURES).find(([, f]) => f.keywords?.test(words));
  return guess ? guess[0] : SKY[seedOf(p.id) % SKY.length];
}

// Choices of the settings form: [value written in project.yaml (the first alias), label].
export const figureChoices = () => Object.values(FIGURES).map(f => [f.aliases[0], f.label]).sort((a, b) => a[1].localeCompare(b[1], 'fr'));
