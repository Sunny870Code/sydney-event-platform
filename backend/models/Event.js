const mongoose = require('mongoose');

const EventSchema = new mongoose.Schema({
    title: String,
    dateText: String,
    venue: String,
    imageUrl: String,
    originalUrl: { type: String, unique: true },
    status: { type: String, enum: ['new', 'updated', 'inactive', 'imported'], default: 'new' },
    lastScraped: { type: Date, default: Date.now },
    importedAt: Date
});

module.exports = mongoose.model('Event', EventSchema);