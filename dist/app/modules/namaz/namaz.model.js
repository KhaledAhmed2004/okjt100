"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SalahConfigModel = exports.PrayerStepModel = void 0;
const mongoose_1 = require("mongoose");
const VerseSchema = new mongoose_1.Schema({
    verseNumber: { type: Number, required: true },
    verseKey: { type: String, required: true },
    arabicText: { type: String, required: true },
    transliteration: { type: String, required: true },
    translation: { type: String, required: true },
    audioUrl: { type: String, default: null },
}, { _id: false });
const PrayerStepSchema = new mongoose_1.Schema({
    stepKey: { type: String, required: true, unique: true },
    order: { type: Number, required: true },
    stepName: { type: String, required: true },
    arabicText: { type: String, required: function () { return !this.isPlaceholder; } },
    transliteration: { type: String, required: function () { return !this.isPlaceholder; } },
    translation: { type: String, required: function () { return !this.isPlaceholder; } },
    isPlaceholder: { type: Boolean, default: false },
    audioUrl: { type: String, default: null },
    verses: { type: [VerseSchema], default: undefined },
}, { timestamps: true });
PrayerStepSchema.index({ order: 1 });
const RakatConfigSchema = new mongoose_1.Schema({
    rakat: { type: Number, required: true, min: 1 },
    surahNumber: { type: Number, required: true, min: 1, max: 114 },
    surahName: { type: String, required: true },
    verses: { type: [VerseSchema], default: [] },
}, { _id: false });
const SalahConfigSchema = new mongoose_1.Schema({
    salahType: {
        type: String,
        enum: ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'],
        required: true,
        unique: true,
    },
    // Per-rakat surah assignments — replaces the old single surahNumber field
    rakats: { type: [RakatConfigSchema], required: true, default: [] },
}, { timestamps: true });
exports.PrayerStepModel = (0, mongoose_1.model)('PrayerStep', PrayerStepSchema);
exports.SalahConfigModel = (0, mongoose_1.model)('SalahConfig', SalahConfigSchema);
