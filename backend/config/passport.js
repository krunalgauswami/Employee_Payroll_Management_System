// config/passport.js
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const db = require('./db'); // તમારો MySQL કનેક્શન

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL, // http://localhost:5000/api/auth/google/callback
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value;
        const name = profile.displayName;
        const photo = profile.photos?.[0]?.value;

        if (!email) {
          return done(new Error('Google account has no email'), null);
        }

        // ✅ ચેક કરો કે યુઝર પહેલેથી છે કે નહીં
        const [existing] = await db.query(
          'SELECT * FROM users WHERE email = ?',
          [email]
        );

        if (existing.length > 0) {
          // જૂનો યુઝર — Google ID અપડેટ કરો (જો પહેલી વાર Google થી લોગિન કરે)
          const user = existing[0];

          if (!user.google_id) {
            await db.query(
              'UPDATE users SET google_id = ?, photo = COALESCE(photo, ?) WHERE user_id = ?',
              [profile.id, photo, user.user_id]
            );
          }

          return done(null, user);
        }

        // ✅ નવો યુઝર બનાવો
        const [result] = await db.query(
          `INSERT INTO users 
            (name, email, password, google_id, photo, role, status, created_at)
           VALUES (?, ?, ?, ?, ?, 'employee', 'active', NOW())`,
          [name, email, null, profile.id, photo]
        );

        const [newUser] = await db.query(
          'SELECT * FROM users WHERE user_id = ?',
          [result.insertId]
        );

        return done(null, newUser[0]);
      } catch (err) {
        console.error('Google Strategy Error:', err);
        return done(err, null);
      }
    }
  )
);

// ✅ Session માટે — યુઝરને session માં સ્ટોર કરો
passport.serializeUser((user, done) => {
  done(null, user.user_id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM users WHERE user_id = ?',
      [id]
    );
    done(null, rows[0] || null);
  } catch (err) {
    done(err, null);
  }
});

module.exports = passport;