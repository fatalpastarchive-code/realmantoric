/**
 * Every member has arms of his own, drawn from his name: a shield, how it is divided, two colours and a charge.
 * The same name always gives the same arms.
 */
const DIVISIONS = [
  "",
  "M32 0H64V66H32Z",
  "M0 32H64V66H0Z",
  "M0 0H64L0 66Z",
  "M0 0L64 66H0Z",
  "M32 0H64V32H32ZM0 32H32V66H0Z",
  "M0 66L32 24L64 66Z",
  "M0 0H64V20H0Z",
  "M22 0H42V66H22Z",
  "M0 23H64V41H0Z",
  "M0 0H18V66H0ZM46 0H64V66H46Z",
  "M0 -6L64 50V72L0 16Z",
];

/** Field, second colour, charge. Dark enough for the page, with a charge that reads on both. */
const COLOURS = [
  ["#3a2417", "#7a4526", "#f3dcc4"],
  ["#1f2a38", "#3f5877", "#e4ebf4"],
  ["#3b161c", "#7c2f3a", "#f6d9d3"],
  ["#2b2a17", "#686432", "#f2ebc4"],
  ["#262626", "#565656", "#f4f4f4"],
  ["#2a1c36", "#5b4273", "#eadff2"],
  ["#33270f", "#8a6a21", "#fbeec6"],
  ["#13291d", "#33613f", "#dcecd9"],
];

const CHARGES = [
  "M32 20a11 11 0 1 1 0 22a11 11 0 0 1 0-22Z",
  "M32 17L43 31L32 45L21 31Z",
  "M18 40L32 25L46 40V31L32 16L18 31Z",
  "M32 19a12 12 0 1 1 0 24a12 12 0 0 1 0-24ZM32 25a6 6 0 1 0 0 12a6 6 0 0 0 0-12Z",
  "M20 23H44V28H20ZM20 34H44V39H20Z",
  "M32 18L45 41H19Z",
  "M32 15L36 27L48 31L36 35L32 47L28 35L16 31L28 27Z",
  "M22 21H42V41H22Z",
  "M22 20a5 5 0 1 1 0 10a5 5 0 0 1 0-10ZM42 20a5 5 0 1 1 0 10a5 5 0 0 1 0-10ZM32 35a5 5 0 1 1 0 10a5 5 0 0 1 0-10Z",
  "M20 24V18H25V22H29.500V18H34.500V22H39V18H44V24L41 28V43H23V28Z",
];

function hash(text: string) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  // Mix the bits, so that names which differ by one letter do not look related.
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

export function armsOf(name: string) {
  const h = hash(name.toLowerCase());
  return {
    division: DIVISIONS[h % DIVISIONS.length],
    colours: COLOURS[Math.floor(h / 12) % COLOURS.length],
    charge: CHARGES[Math.floor(h / 96) % CHARGES.length],
  };
}
