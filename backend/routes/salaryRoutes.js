const router = require('express').Router();
const ctrl = require('../controllers/salaryController');
const { auth } = require('../middleware/auth');

router.use(auth);

router.get('/my', ctrl.getMySalary);
router.get('/', ctrl.getAll);
router.get('/:id', ctrl.getOne);
router.post('/', ctrl.create);
router.put('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);

module.exports = router;