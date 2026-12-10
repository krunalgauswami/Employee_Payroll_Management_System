const router = require('express').Router();
const ctrl = require('../controllers/passwordController');
const validate = require('../middleware/validate');
const {
  forgotPasswordValidator,
  resetPasswordValidator,
} = require('../validators/passwordValidator');

router.post('/forgot-password', forgotPasswordValidator, validate, ctrl.forgotPassword);
router.post('/reset-password/:token', resetPasswordValidator, validate, ctrl.resetPassword);

module.exports = router;