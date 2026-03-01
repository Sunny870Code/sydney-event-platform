const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const passport = require('passport');
const session = require('express-session');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const axios = require('axios');
const cheerio = require('cheerio');
require('dotenv').config();

const Event = require('./models/Event'); 
const app = express();

// Middleware
app.use(cors({
    origin: "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true
}));
app.use(express.json());
app.use(session({ secret: process.env.SESSION_SECRET, resave: false, saveUninitialized: true }));
app.use(passport.initialize());
app.use(passport.session());

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.log(err));

// --- Google OAuth Strategy ---
passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: "/auth/google/callback"
  },
  (accessToken, refreshToken, profile, done) => {
    
    return done(null, profile);
  }
));

passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((obj, done) => done(null, obj));

// --- Auth Routes ---
app.get('/auth/google', passport.authenticate('google', { scope: ['profile', 'email'] }));

app.get('/auth/google/callback', 
  passport.authenticate('google', { failureRedirect: '/' }),
  (req, res) => res.redirect(process.env.CLIENT_URL + '/dashboard')
);

app.get('/api/logout', (req, res) => {
  req.logout(() => res.redirect(process.env.CLIENT_URL));
});

// --- Scraper Logic  ---
app.get('/api/scrape', async (req, res) => {
    try {
        // Target: Eventfinda Sydney 
        const { data } = await axios.get('https://www.eventfinda.com.au/whatson/events/sydney');
        const $ = cheerio.load(data);
        
        const currentUrls = [];

        $('.v-card').each(async (i, el) => {
            const title = $(el).find('.url').text().trim();
            const originalUrl = "https://www.eventfinda.com.au" + $(el).find('.url').attr('href');
            const venue = $(el).find('.location').text().trim();
            const dateText = $(el).find('.date').text().trim();
            const imageUrl = $(el).find('img').attr('data-src') || $(el).find('img').attr('src');
            
            currentUrls.push(originalUrl);

            // Logic: Upsert 
            const existing = await Event.findOne({ originalUrl });
            
            if (!existing) {
                await Event.create({ title, originalUrl, venue, dateText, imageUrl, status: 'new' });
            } else {
                // Check if date or title changed to mark as 'updated'
                if (existing.dateText !== dateText) {
                    existing.status = 'updated';
                    existing.dateText = dateText;
                    await existing.save();
                }
            }
        });

        // Mark inactive: If event is in DB but NOT in current scrape results
        await Event.updateMany(
            { originalUrl: { $nin: currentUrls }, status: { $ne: 'imported' } },
            { status: 'inactive' }
        );

        res.json({ message: "Scrape successful" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Dashboard & Public Routes ---
app.get('/api/events', async (req, res) => {
    const events = await Event.find().sort({ lastScraped: -1 });
    res.json(events);
});


app.post('/api/import/:id', async (req, res) => {
    const event = await Event.findByIdAndUpdate(req.params.id, {
        status: 'imported',
        importedAt: new Date(),
        importedBy: 'Admin' 
    }, { new: true });
    res.json(event);
});

const PORT = 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));