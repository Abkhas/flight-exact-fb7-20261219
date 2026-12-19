// The campaign board: nine rescue sorties, eighteen stages and three storm fronts.
// Every count shown in the title comes from these arrays.

export const FRONTS = Object.freeze([
  {
    id: 0,
    name: 'THE OUTER BAND',
    phaseText: 'LOW CLOUD',
    gustKt: 17,
    color: '#6fb1c8',
    icon: 'band',
    blurb: 'Low cloud, long swell, gust cells on the outer islands.',
  },
  {
    id: 1,
    name: 'THE GUST FRONT',
    phaseText: 'GUST CELLS',
    gustKt: 25,
    color: '#e6a04a',
    icon: 'gust',
    blurb: 'Rain bands and downdraughts ahead of the main front.',
  },
  {
    id: 2,
    name: 'THE STORM WALL',
    phaseText: 'THE WALL',
    gustKt: 32,
    color: '#d64535',
    icon: 'wall',
    blurb: 'The wall itself. Landfall when it reaches the bay.',
  },
]);

export const SORTIES = Object.freeze([
  {
    id: 1,
    key: 'check-ride',
    name: 'CHECK RIDE',
    job: 'Circuit and landing.',
    frontId: 0,
    frontPhase: 1,
    gustKt: 12,
    heading: 90,
    runway: '09',
    seaLane: 9,
    routeLengthNm: 2.6,
    ringCount: 4,
    gateCount: 4,
    gateMin: 72,
    gateMax: 88,
    durationSec: 240,
    startAlt: 320,
    startSpeed: 86,
    startFuelPct: 78,
    stages: [
      {
        title: 'CIRCUIT AND LANDING',
        goals: [
          { id: 's1-rings', label: 'Take off and fly the circuit', type: 'rings', target: 4 },
          { id: 's1-land', label: 'Land on sea lane 09', type: 'land', target: 1 },
        ],
      },
    ],
    brief: 'A clean circuit over the outer karsts. Keep the ball centred and land on sea lane 09.',
  },
  {
    id: 2,
    key: 'the-narrows',
    name: 'THE NARROWS',
    job: 'Gorge run against the clock.',
    frontId: 0,
    frontPhase: 1,
    gustKt: 13,
    heading: 132,
    runway: '18',
    seaLane: 18,
    routeLengthNm: 3.0,
    ringCount: 8,
    gateCount: 8,
    gateMin: 74,
    gateMax: 90,
    durationSec: 270,
    startAlt: 340,
    startSpeed: 88,
    startFuelPct: 76,
    stages: [
      {
        title: 'THE GORGE',
        goals: [
          { id: 's2-rings', label: 'Thread 8 rings through the narrows', type: 'rings', target: 8 },
          { id: 's2-gates', label: 'Hold 8 speed gates on speed', type: 'gates', target: 8 },
        ],
      },
      {
        title: 'SEA LANE 18',
        goals: [{ id: 's2-land', label: 'Land on sea lane 18', type: 'land', target: 1 }],
      },
    ],
    brief: 'The karst gorge is tight. On speed through every gate, then break left for sea lane 18.',
  },
  {
    id: 3,
    key: 'storm-warning',
    name: 'STORM WARNING',
    job: 'Flares over five fleets.',
    frontId: 0,
    frontPhase: 2,
    gustKt: 15,
    heading: 200,
    runway: '24',
    seaLane: 24,
    routeLengthNm: 3.2,
    ringCount: 6,
    gateCount: 6,
    gateMin: 72,
    gateMax: 88,
    durationSec: 300,
    startAlt: 360,
    startSpeed: 88,
    startFuelPct: 74,
    special: { flares: 5 },
    stages: [
      {
        title: 'FIVE FLEETS',
        goals: [
          { id: 's3-flare', label: 'Flare five fleets', type: 'flare', target: 5 },
          { id: 's3-rings', label: 'Thread 6 rings', type: 'rings', target: 6 },
        ],
      },
      {
        title: 'SEA LANE 24',
        goals: [{ id: 's3-land', label: 'Land on sea lane 24', type: 'land', target: 1 }],
      },
    ],
    brief: 'Five fishing fleets are still out. Flare each one, then get down on sea lane 24.',
  },
  {
    id: 4,
    key: 'medevac-cua-van',
    name: 'MEDEVAC AT CUA VAN',
    job: 'Water landing and patient lift.',
    frontId: 0,
    frontPhase: 2,
    gustKt: 17,
    heading: 242,
    runway: '24',
    seaLane: 24,
    routeLengthNm: 3.0,
    ringCount: 6,
    gateCount: 6,
    gateMin: 70,
    gateMax: 84,
    durationSec: 330,
    startAlt: 360,
    startSpeed: 86,
    startFuelPct: 72,
    special: { medevac: true, seaLane: 24 },
    stages: [
      {
        title: 'SEA LANE 24',
        goals: [
          { id: 's4-land', label: 'Land on sea lane 24', type: 'land', target: 1 },
          { id: 's4-crew', label: 'Load the patient', type: 'crew', target: 1 },
        ],
      },
      {
        title: 'LIFT OFF',
        goals: [
          { id: 's4-rings', label: 'Thread 4 rings out of Cua Van', type: 'rings', target: 4 },
          { id: 's4-gates', label: 'Hold 4 speed gates on speed', type: 'gates', target: 4 },
        ],
      },
    ],
    brief: 'Swell one metre at Cua Van. Get the hull down on lane 24, load the patient, and climb out clean.',
  },
  {
    id: 5,
    key: 'lost-junk',
    name: 'LOST JUNK',
    job: 'Fog search, escort Ba Sau.',
    frontId: 1,
    frontPhase: 1,
    gustKt: 22,
    heading: 180,
    runway: '18',
    seaLane: 18,
    routeLengthNm: 3.6,
    ringCount: 8,
    gateCount: 8,
    gateMin: 72,
    gateMax: 88,
    durationSec: 250,
    startAlt: 330,
    startSpeed: 86,
    startFuelPct: 70,
    special: { fog: true, search: true, escort: true },
    stages: [
      {
        title: 'FOG SEARCH',
        goals: [
          { id: 's5-search', label: 'Find the lost junk', type: 'search', target: 1 },
          { id: 's5-escort', label: 'Escort Ba Sau', type: 'escort', target: 1 },
        ],
      },
      {
        title: 'SEA LANE 18',
        goals: [{ id: 's5-land', label: 'Land on sea lane 18', type: 'land', target: 1 }],
      },
    ],
    brief: 'Ba Sau is somewhere in the fog bank. Find her, shadow her home, and land on sea lane 18.',
  },
  {
    id: 6,
    key: 'supply-run',
    name: 'SUPPLY RUN',
    job: 'Low, slow crate drops.',
    frontId: 1,
    frontPhase: 2,
    gustKt: 25,
    heading: 210,
    runway: '24',
    seaLane: 24,
    routeLengthNm: 3.2,
    ringCount: 6,
    gateCount: 6,
    gateMin: 68,
    gateMax: 82,
    durationSec: 230,
    startAlt: 300,
    startSpeed: 82,
    startFuelPct: 68,
    special: { drops: 4 },
    stages: [
      {
        title: 'CRATE DROPS',
        goals: [
          { id: 's6-drop', label: 'Drop 4 crates on the markers', type: 'drop', target: 4 },
          { id: 's6-gates', label: 'Hold 6 speed gates on speed', type: 'gates', target: 6 },
        ],
      },
      {
        title: 'SEA LANE 24',
        goals: [{ id: 's6-land', label: 'Land on sea lane 24', type: 'land', target: 1 }],
      },
    ],
    brief: 'Four villages need crates. Stay low, stay slow, and put each crate on its marker.',
  },
  {
    id: 7,
    key: 'lighthouse-keeper',
    name: 'LIGHTHOUSE KEEPER',
    job: 'Cliff strip, beat the swell.',
    frontId: 2,
    frontPhase: 1,
    gustKt: 28,
    heading: 300,
    runway: '27',
    seaLane: 27,
    routeLengthNm: 3.4,
    ringCount: 8,
    gateCount: 8,
    gateMin: 72,
    gateMax: 88,
    durationSec: 250,
    startAlt: 350,
    startSpeed: 88,
    startFuelPct: 66,
    special: { cliff: true },
    stages: [
      {
        title: 'THE CLIFF STRIP',
        goals: [
          { id: 's7-land', label: 'Land on the cliff strip', type: 'land', target: 1 },
          { id: 's7-crew', label: 'Lift the keeper', type: 'crew', target: 1 },
        ],
      },
      {
        title: 'SWELL RUN',
        goals: [
          { id: 's7-flare', label: 'Flare the pier', type: 'flare', target: 1 },
          { id: 's7-rings', label: 'Thread 4 rings home', type: 'rings', target: 4 },
        ],
      },
    ],
    brief: 'The keeper has held the light too long. Land on the cliff strip, lift him, and flare the pier on the way out.',
  },
  {
    id: 8,
    key: 'heavens-gate',
    name: 'HEAVEN\'S GATE',
    job: 'Sick engine, through the arch.',
    frontId: 2,
    frontPhase: 2,
    gustKt: 30,
    heading: 250,
    runway: '27',
    seaLane: 27,
    routeLengthNm: 3.8,
    ringCount: 10,
    gateCount: 10,
    gateMin: 74,
    gateMax: 90,
    durationSec: 243,
    startAlt: 380,
    startSpeed: 90,
    startFuelPct: 64,
    special: { sickEngine: true, arch: true },
    stages: [
      {
        title: 'THE ARCH',
        goals: [
          { id: 's8-rings', label: 'Thread the arch at Heaven\'s Gate', type: 'rings', target: 6 },
          { id: 's8-gates', label: 'Hold 6 speed gates on speed', type: 'gates', target: 6 },
        ],
      },
      {
        title: 'SEA LANE 27',
        goals: [{ id: 's8-land', label: 'Land on sea lane 27', type: 'land', target: 1 }],
      },
    ],
    brief: 'The right engine is running hot. Keep the ball centred through the arch and land 27 before the wall.',
  },
  {
    id: 9,
    key: 'last-light',
    name: 'LAST LIGHT',
    job: 'Crew, flare, and the run home.',
    frontId: 2,
    frontPhase: 3,
    gustKt: 32,
    heading: 277,
    runway: '27',
    seaLane: 27,
    routeLengthNm: 3.0,
    ringCount: 12,
    gateCount: 16,
    gateMin: 72,
    gateMax: 84,
    durationSec: 260,
    startAlt: 330,
    startSpeed: 90,
    startFuelPct: 62,
    special: { final: true, seaLane: 24 },
    stages: [
      {
        title: 'CUA VAN PICKUP',
        goals: [
          { id: 's9-land24', label: 'Land on sea lane 24', type: 'land', target: 1 },
          { id: 's9-crew', label: 'Load the last crew', type: 'crew', target: 1 },
        ],
      },
      {
        title: 'PIER 3 FLARE',
        goals: [{ id: 's9-flare', label: 'Flare onto Pier 3', type: 'flare', target: 1 }],
      },
      {
        title: 'THE RUN HOME',
        goals: [
          { id: 's9-rings', label: 'Thread 12 rings', type: 'rings', target: 12 },
          { id: 's9-gates', label: 'Hold speed gates', type: 'gates', target: 16 },
          { id: 's9-land27', label: 'Land 27 by landfall', type: 'land', target: 1 },
        ],
      },
    ],
    brief: 'The last crew is at Cua Van, Pier 3 needs a flare, and the wall is on the horizon. Land 27 before landfall.',
  },
]);

export function getSortie(index) {
  return SORTIES[Math.max(0, Math.min(SORTIES.length - 1, index))];
}

export function getFront(frontId) {
  return FRONTS[Math.max(0, Math.min(FRONTS.length - 1, frontId))];
}

export function sortieFront(sortie) {
  return getFront(sortie.frontId);
}

export function stageCount() {
  return SORTIES.reduce((sum, sortie) => sum + sortie.stages.length, 0);
}

export function sortieGoals(sortie) {
  const out = [];
  sortie.stages.forEach((stage, stageIndex) => {
    stage.goals.forEach((goal) => {
      out.push({ ...goal, stageIndex, stageTitle: stage.title });
    });
  });
  return out;
}

export function sortieByKey(key) {
  return SORTIES.find((sortie) => sortie.key === key) ?? SORTIES[0];
}

export const BOARD_COUNTS = Object.freeze({
  sorties: SORTIES.length,
  stages: stageCount(),
  fronts: FRONTS.length,
});
