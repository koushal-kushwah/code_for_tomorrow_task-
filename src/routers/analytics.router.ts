// import express from 'express';
// import {
//     fetchMultipleCitiesController,
//     fetchSingleCityController,

// } from '../controllers/analyticsController.js';

// const router = express.Router();

// router.post('/cities', fetchMultipleCitiesController);
// router.get('/city/:name', fetchSingleCityController);


// export default router;

import express from 'express';
import {
    fetchMultipleCitiesController,
    fetchSingleCityController,
    clearWeatherCacheController
} from '../controllers/analyticsController.js';

const router = express.Router();

router.post('/cities', fetchMultipleCitiesController);
router.get('/city/:name', fetchSingleCityController);
router.delete('/cache', clearWeatherCacheController);

export default router;