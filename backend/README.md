# Sydney Event Scraper Platform

A full-stack MERN application that scrapes, stores, and displays events in Sydney, Australia.

## Features
- **Auto-Scraping**: Fetches events from public sources using Cheerio.
- **Lead Capture**: Collects user emails before redirecting to ticket sources.
- **Admin Dashboard**: Manage event statuses (New, Updated, Inactive, Imported).
- **Google OAuth**: Secure authentication for the admin dashboard.

## Setup Instructions

### Backend
1. Navigate to `/backend`.
2. Run `npm install`.
3. Create a `.env` file with your `MONGO_URI`, `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET`.
4. Run `node server.js`.

### Frontend
1. Navigate to `/client`.
2. Run `npm install`.
3. Run `npm start`.

### Scrape Data
Visit `http://localhost:5000/api/scrape` once the server is running to populate the database.