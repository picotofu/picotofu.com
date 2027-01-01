import { createFireplaceScene, meta as fireplaceMeta } from './fireplace.js';
import { createSnowScene, meta as snowMeta } from './snow.js';
import { createRainScene, meta as rainMeta } from './rain.js';
import { createAuroraScene, meta as auroraMeta } from './aurora.js';
import { createFirefliesScene, meta as firefliesMeta } from './fireflies.js';
import { createOceanScene, meta as oceanMeta } from './ocean.js';
import { createSakuraScene, meta as sakuraMeta } from './sakura.js';
import { createMeteorScene, meta as meteorMeta } from './meteor.js';
import { createKoiScene, meta as koiMeta } from './koi.js';
import { createFireworksScene, meta as fireworksMeta } from './fireworks.js';

export {
  createFireplaceScene,
  createSnowScene,
  createRainScene,
  createAuroraScene,
  createFirefliesScene,
  createOceanScene,
  createSakuraScene,
  createMeteorScene,
  createKoiScene,
  createFireworksScene,
};

export const SCENES = {
  fireplace: createFireplaceScene,
  snow: createSnowScene,
  rain: createRainScene,
  aurora: createAuroraScene,
  fireflies: createFirefliesScene,
  ocean: createOceanScene,
  sakura: createSakuraScene,
  meteor: createMeteorScene,
  koi: createKoiScene,
  fireworks: createFireworksScene,
};

export const SCENE_LIST = [
  fireplaceMeta,
  snowMeta,
  rainMeta,
  auroraMeta,
  firefliesMeta,
  oceanMeta,
  sakuraMeta,
  meteorMeta,
  koiMeta,
  fireworksMeta,
];
