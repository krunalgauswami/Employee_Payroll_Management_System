const { body } = require('express-validator');

exports.forgotPasswordValidator = [
  body('email').trim().isEmail().withMessage('Valid email required'),
];

exports.resetPasswordValidator = [
  body('password').isLength({ min: 6 }).withMessage('Password min 6 characters'),
];