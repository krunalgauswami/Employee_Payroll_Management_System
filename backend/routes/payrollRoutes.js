const router = require('express').Router();
const ctrl = require('../controllers/payrollController');
const { auth } = require('../middleware/auth');

router.use(auth);

router.get('/stats', ctrl.stats);
router.get('/', ctrl.list);
router.post('/process', ctrl.process);
router.get('/:id', ctrl.getOne);
router.post('/', ctrl.create);
router.put('/:id', ctrl.update);
router.patch('/:id/status', ctrl.updateStatus);   // ← Status update route
router.delete('/:id', ctrl.remove);

module.exports = router;