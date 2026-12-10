const router = require('express').Router();
const ctrl = require('../controllers/masterController');
const { auth } = require('../middleware/auth');

router.use(auth);

/* Departments */
router.get('/departments', ctrl.listDepartments);
router.post('/departments', ctrl.createDepartment);
router.put('/departments/:id', ctrl.updateDepartment);
router.delete('/departments/:id', ctrl.deleteDepartment);

/* Designations */
router.get('/designations', ctrl.listDesignations);
router.post('/designations', ctrl.createDesignation);
router.put('/designations/:id', ctrl.updateDesignation);
router.delete('/designations/:id', ctrl.deleteDesignation);

/* Payroll Years */
router.get('/years', ctrl.listYears);
router.post('/years', ctrl.createYear);
router.put('/years/:id', ctrl.updateYear);
router.delete('/years/:id', ctrl.deleteYear);

module.exports = router;