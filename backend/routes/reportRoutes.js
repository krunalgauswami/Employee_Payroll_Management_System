const router = require('express').Router();
const ctrl = require('../controllers/reportController');
const { auth } = require('../middleware/auth');

router.use(auth);

router.get('/salary', ctrl.salaryReport);
router.get('/tds', ctrl.tdsReport);
router.get('/bonus', ctrl.bonusReport);
router.get('/increment', ctrl.incrementReport);
router.get('/analysis', ctrl.analysis);

module.exports = router;