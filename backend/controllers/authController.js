const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const UserModel = require('../models/userModel');

const signToken = (user) =>
  jwt.sign(
    {
      user_id: user.user_id,
      email: user.email,
      role: user.role,
      name: user.name,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES || '1d' }
  );

/* ---------------- LOGIN ---------------- */
exports.login = async (req, res) => {
  console.log('\n🔵🔵🔵 LOGIN REQUEST RECEIVED 🔵🔵🔵');
  console.log('Body:', req.body);
  
  try {
    const { email, password } = req.body;
    
    console.log('📧 Email:', email);
    console.log('🔑 Password length:', password?.length);
    console.log('🔑 Password:', password);

    const user = await UserModel.findByEmail(email);
    
    console.log('👤 User found?', user ? 'YES' : 'NO');
    
    if (user) {
      console.log('   user_id:', user.user_id);
      console.log('   email:', user.email);
      console.log('   role:', user.role);
      console.log('   status:', user.status);
      console.log('   hash length:', user.password?.length);
      console.log('   hash:', user.password);
    }

    if (!user) {
      console.log('❌ Returning 401: User not found');
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.status !== 'active') {
      console.log('❌ Returning 403: Inactive user');
      return res.status(403).json({ message: 'Account is inactive. Contact admin.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    console.log('🔐 Password match:', isMatch);

    if (!isMatch) {
      console.log('❌ Returning 401: Password mismatch');
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    console.log('✅ Password verified!');

    const token = signToken(user);

    let employee = null;
    if (user.role === 'employee') {
      employee = await UserModel.getLinkedEmployee(user.user_id);
    }

    delete user.password;

    console.log('✅✅✅ LOGIN SUCCESS ✅✅✅\n');

    return res.json({
      message: 'Login successful',
      token,
      user: { ...user, employee },
    });
  } catch (err) {
    console.error('🔥 LOGIN ERROR:', err);
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/* ---------------- REGISTER ---------------- */
exports.register = async (req, res) => {
  try {
    const { name, email, password, role, phone } = req.body;

    const existing = await UserModel.findByEmail(email);
    if (existing) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const user_id = await UserModel.create({
      name,
      email,
      password: hashed,
      role: role || 'employee',
      phone: phone || null,
    });

    return res.status(201).json({
      message: 'User registered successfully',
      user_id,
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ message: 'Server error', error: err.message });
  }
};

/* ---------------- GET ME ---------------- */
exports.me = async (req, res) => {
  try {
    const user = await UserModel.findById(req.user.user_id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    let employee = null;
    if (user.role === 'employee') {
      employee = await UserModel.getLinkedEmployee(req.user.user_id);
    }

    return res.json({ user: { ...user, employee } });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

/* ---------------- LOGOUT ---------------- */
exports.logout = async (req, res) => {
  return res.json({ message: 'Logged out successfully' });
};