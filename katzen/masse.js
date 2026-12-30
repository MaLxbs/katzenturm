'use strict';
/* Maße der Sticker in cm. w/h: Bildgröße, ax/ay: Punkt, auf dem die Katze sitzt (von links oben).
   gross/zu: Ausschnitt [x,y,w,h] für große Pupillen und geschlossene Augen. */
const MASSE = {
  avi: {w: 51.6, h: 56.24, ax: 23.378, ay: 52.5, gross: [33.44, 10.0, 11.52, 6.56], zu: [34.56, 11.44, 9.28, 3.6]},
  kaya: {w: 49.92, h: 67.84, ax: 25.294, ay: 53.162, gross: [15.36, 20.96, 18.8, 8.64], zu: [16.48, 22.56, 16.4, 5.44]},
  maja: {w: 24.0, h: 31.882, ax: 12.465, ay: 28.627, gross: [3.882, 6.941, 5.765, 3.118], zu: [4.235, 7.353, 5.0, 2.176]},
  schwanz: {w: 29.6, h: 24.96, ax: 24.054, ay: 7.568}
};
