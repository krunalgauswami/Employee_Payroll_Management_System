const router = require('express').Router();
const ctrl = require('../controllers/employeeController');
const { auth } = require('../middleware/auth');

router.use(auth);

/* ============ Routes ============ */
router.get('/', ctrl.list);
router.get('/next-code', ctrl.nextCode);

// Photo upload
router.post('/upload-photo', ...ctrl.uploadPhoto);

/* ============ Dynamic ID routes (LAST) ============ */
router.get('/:id', ctrl.getOne);
router.post('/', ctrl.create);
router.put('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);

module.exports = router;