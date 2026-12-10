const router = require('express').Router();
const ctrl = require('../controllers/userController');
const { auth } = require('../middleware/auth');

router.use(auth);

router.get('/profile', ctrl.getProfile);
router.put('/profile', ctrl.updateProfile);
router.post('/upload-photo', ...ctrl.uploadPhoto);
router.put('/change-password', ctrl.changePassword);

module.exports = router;