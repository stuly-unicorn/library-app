// Every surface has a ramp of 10 colours, from deep shadow (0) to full light (9).
// The light in the room decides which step is used, so everything belongs to the same evening.
import { mix, hex, ramp } from './pixel.js';

const list = [];
const add = (colors) => { list.push(colors); return list.length - 1; };
export const rampOf = (id) => list[id];

// Builds a ramp around one colour: shadows drift to warm brown, lights drift to lamplight.
export function rampFrom(base, { dark = '#0f0a08', light = '#ffdf9f' } = {}) {
  const b = hex(base), d = hex(dark), l = hex(light);
  return add([0.1, 0.24, 0.42, 0.62, 0.82].map((t) => mix(d, b, t)).concat(b, [0.24, 0.46, 0.68, 0.88].map((t) => mix(b, l, t))));
}
const fixed = (...c) => add(ramp(...c));

export const M = {
  wood: fixed('#110b08', '#1d130c', '#2a1a11', '#3b2517', '#51331e', '#6d4526', '#8a5a33', '#ab7640', '#cf9a58', '#efc583'),
  walnut: fixed('#0f0908', '#190f0c', '#251611', '#341f17', '#472a1e', '#5f3926', '#7a4b2f', '#996439', '#bd854b', '#e3b273'),
  floor: fixed('#0f0a08', '#1a110c', '#261910', '#352316', '#4a301d', '#654227', '#855933', '#ad7a42', '#d9a866', '#ffd694'),
  wall: fixed('#0d0f0c', '#151812', '#1e231a', '#293022', '#383d2a', '#4c4c30', '#666039', '#867546', '#ac9258', '#d4b878'),
  wine: fixed('#14080a', '#210c10', '#331217', '#48191f', '#632627', '#823630', '#a34a3a', '#c4684a', '#e29062', '#f9c28c'),
  navy: fixed('#0b0c12', '#11151f', '#1a202e', '#252d3f', '#343e52', '#4a5566', '#666f7a', '#8a8c8c', '#b5ab9b', '#e2cda9'),
  mustard: fixed('#160e06', '#26190a', '#3c280f', '#573b15', '#75511d', '#966b28', '#b88839', '#d6a650', '#efc678', '#ffe6ad'),
  brass: fixed('#1a1007', '#30200d', '#4d3415', '#6f4e20', '#946d2e', '#b88d42', '#d4ad60', '#ecca86', '#f9e3b0', '#fff6d8'),
  cream: fixed('#1d1510', '#32261c', '#4d3d2d', '#6b5742', '#8b7557', '#ad9572', '#ccb58d', '#e5d3af', '#f5e8cc', '#fffaea'),
  glaze: fixed('#0a1213', '#0f1c1f', '#162a2e', '#203c40', '#2f5455', '#43706f', '#5d908a', '#82b0a3', '#b1d1c0', '#e4f1e0'),
  fur: fixed('#1c130d', '#34261b', '#544031', '#78604b', '#9c8268', '#bfa587', '#d9c4a5', '#ebdbc0', '#f6ebd6', '#fffaf0'), // Siamese cream
  seal: fixed('#0e0806', '#18100c', '#251914', '#34241c', '#463128', '#5a4034', '#745646', '#927059', '#b59277', '#dbbd9c'), // Siamese face, ears, paws and tail
  blue: fixed('#0a1016', '#121d28', '#1d3042', '#2b4860', '#3f6788', '#5a8db6', '#7fb3e0', '#a3cbeb', '#c8e1f3', '#ecf6fc'), // Siamese eyes
  coffee: fixed('#0b0504', '#150a06', '#231009', '#381b0d', '#542a13', '#78401b', '#a05e29', '#c98743', '#e8b46e', '#fbdca6'),
  ice: fixed('#15130f', '#28241d', '#453f35', '#686053', '#8d8576', '#b0a99b', '#cdc8bc', '#e3e0d6', '#f4f2ea', '#ffffff'),
  leaf: fixed('#090e0a', '#101910', '#182617', '#23371f', '#334c28', '#486535', '#648144', '#879f58', '#b1be78', '#dedda3'),
  clay: fixed('#170c08', '#29150e', '#412116', '#5d3020', '#7c432c', '#9c5a3b', '#bb7750', '#d6986c', '#ecbd92', '#fce2bf'),
  iron: fixed('#0c0a0a', '#141111', '#1e1a19', '#2b2523', '#3c3430', '#524740', '#6e6054', '#928070', '#bba791', '#e6d3b8'),
};

// The four kinds of note, each a small family of muted leathers and cloths.
export const FAMILY = {
  cute: ['#9c4450', '#b0605c', '#7d3644', '#b87c6c'].map((c) => rampFrom(c)),
  funny: ['#b98a35', '#a56f2c', '#c9a052', '#946023'].map((c) => rampFrom(c)),
  said: ['#3a5664', '#486673', '#33485e', '#617c81'].map((c) => rampFrom(c)),
  other: ['#55693f', '#6d7a50', '#3f553b', '#83875f'].map((c) => rampFrom(c)),
};

// Evening sky, from high up to the horizon.
export const SKY = ramp('#4b4a6b', '#665675', '#86647b', '#a8757a', '#c88872', '#e3a06a', '#f4b96b', '#fdd07d', '#ffe3a0', '#fff3c8');
export const LAMP = ramp('#8a4a20', '#b0672c', '#d18a3e', '#e9a955', '#ffbd6e', '#ffd08a', '#ffe0a8', '#fff0cb', '#fffbe9');
