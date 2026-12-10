const { OAuth2Client } = require('google-auth-library');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const db = require('../config/db');

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

exports.googleLogin = async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({ message: 'Google credential missing' });
    }

    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    const { email, name, picture, sub: googleId } = payload;

    const [rows] = await db.query(
      'SELECT user_id, name, email, role, status FROM users WHERE email = ? LIMIT 1',
      [email]
    );

    let user;

    if (rows.length === 0) {
      const randomPassword = await bcrypt.hash(googleId + Date.now(), 10);

      const [result] = await db.query(
        `INSERT INTO users (name, email, password, role, status)
         VALUES (?, ?, ?, 'employee', 'active')`,
        [name, email, randomPassword]
      );

      user = {
        user_id: result.insertId,
        name,
        email,
        role: 'employee',
        status: 'active',
        picture,
      };
    } else {
      user = { ...rows[0], picture };

      if (user.status !== 'active') {
        return res.status(403).json({ message: 'Account is inactive' });
      }
    }

    const token = jwt.sign(
      { user_id: user.user_id, email: user.email, role: user.role, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES || '1d' }
    );

    return res.json({
      message: 'Google login successful',
      token,
      user: {
        user_id: user.user_id,
        name: user.name,
        email: user.email,
        role: user.role,
        picture: user.picture,
      },
    });
  } catch (err) {
    console.error('Google login error:', err);
    return res.status(401).json({ message: 'Google authentication failed' });
  }
};