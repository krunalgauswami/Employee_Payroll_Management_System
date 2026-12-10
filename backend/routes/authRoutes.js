const router = require('express').Router();
const ctrl = require('../controllers/authController');
const googleCtrl = require('../controllers/googleController');
const validate = require('../middleware/validate');
const { auth } = require('../middleware/auth');
const { loginValidator, registerValidator } = require('../validators/authValidator');

router.post('/login', loginValidator, validate, ctrl.login);
router.post('/register', registerValidator, validate, ctrl.register);
router.post('/google', googleCtrl.googleLogin);
router.get('/me', auth, ctrl.me);
router.post('/logout', auth, ctrl.logout);

module.exports = router;