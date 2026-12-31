'use strict';
/* Verkleidete Katzen, fertig gezeichnet. Maße in cm wie in masse.js, ax/ay ist derselbe Sitzpunkt. thron in eigenen Einheiten. */
const KOSTUEME = {
  'kaya-wikingerin': {w: 49.68, h: 70.48, ax: 25.36, ay: 56.2},
  'kaya-koenigin': {w: 46.88, h: 72.16, ax: 23.76, ay: 57.88},
  'avi-cool': {w: 65.6, h: 60.32, ax: 39.04, ay: 50.6},
  'avi-koenig': {w: 65.6, h: 67.76, ax: 39.04, ay: 58.08},
  'avi-astronaut': {w: 71.28, h: 64.48, ax: 39.04, ay: 54.76},
  'maja-super': {w: 36.471, h: 31.176, ax: 11.176, ay: 26.647},
  'maja-koenigin': {w: 22.471, h: 34.765, ax: 12.118, ay: 32.059},
  'kaya-toast': {w: 57.76, h: 69.36, ax: 29.48, ay: 55.08},
  'avi-schneemann': {w: 66.4, h: 69.68, ax: 39, ay: 59.96},
  'maja-biene': {w: 38.588, h: 35.412, ax: 14.235, ay: 32.706},
  'kaya-einhorn': {w: 59.28, h: 74.64, ax: 29.96, ay: 60.36},
  'avi-koch': {w: 66.48, h: 73.6, ax: 39, ay: 63.88},
  'kaya-pirat': {w: 46.8, h: 72.32, ax: 23.72, ay: 58.04},
  'avi-sushi': {w: 65.6, h: 60.32, ax: 39, ay: 50.6},
  'maja-taucher': {w: 22.176, h: 32.588, ax: 11.824, ay: 29.882},
  'kaya-loewe': {w: 62.56, h: 73.28, ax: 31.32, ay: 59},
  'avi-party': {w: 72.48, h: 75.2, ax: 39, ay: 65.48},
  'krone': {w: 24, h: 17.4, ax: 12, ay: 15.1},
  'thron': {w: 214, h: 287.667, ax: 107, ay: -220.333}
};
