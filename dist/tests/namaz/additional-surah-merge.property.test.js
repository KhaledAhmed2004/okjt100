"use strict";
// Feature: namaz-duwa, Property 9: Additional Surah step is correctly merged from SalahConfig
// Validates: Requirements 3.3, 3.4
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const fc = __importStar(require("fast-check"));
const mongoose_1 = __importDefault(require("mongoose"));
const mongodb_memory_server_1 = require("mongodb-memory-server");
const vitest_1 = require("vitest");
const seed_namaz_1 = require("../../scripts/seed-namaz");
const namaz_model_1 = require("../../app/modules/namaz/namaz.model");
const namaz_service_1 = require("../../app/modules/namaz/namaz.service");
// Arbitrary for a single rakat entry with full surah data
const rakatDataArb = (rakat) => fc.record({
    rakat: fc.constant(rakat),
    surahNumber: fc.integer({ min: 1, max: 114 }),
    surahName: fc.string({ minLength: 1, maxLength: 50 }),
    verses: fc.array(fc.record({
        verseNumber: fc.integer({ min: 1 }),
        verseKey: fc.string({ minLength: 1 }),
        arabicText: fc.string({ minLength: 1 }),
        transliteration: fc.string({ minLength: 1 }),
        translation: fc.string({ minLength: 1 }),
        audioUrl: fc.oneof(fc.constant(null), fc.string({ minLength: 1 })),
    }), { minLength: 1, maxLength: 5 }),
});
// Generate a valid SalahConfig with 1 or 2 rakats
const validSalahConfigArbitrary = fc.record({
    salahType: fc.constantFrom('Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'),
    rakats: fc.oneof(fc.tuple(rakatDataArb(1)).map(([r]) => [r]), fc.tuple(rakatDataArb(1), rakatDataArb(2)).map(([r1, r2]) => [r1, r2])),
});
function seedPrayerSteps() {
    return __awaiter(this, void 0, void 0, function* () {
        for (const step of seed_namaz_1.PRAYER_STEPS) {
            yield namaz_model_1.PrayerStepModel.bulkWrite([{
                    updateOne: { filter: { stepKey: step.stepKey }, update: { $set: step }, upsert: true },
                }]);
        }
    });
}
(0, vitest_1.describe)('Property 9: Additional Surah step is correctly merged from SalahConfig', () => {
    let mongoServer;
    (0, vitest_1.beforeAll)(() => __awaiter(void 0, void 0, void 0, function* () {
        mongoServer = yield mongodb_memory_server_1.MongoMemoryServer.create();
        yield mongoose_1.default.connect(mongoServer.getUri());
        yield seedPrayerSteps();
    }));
    (0, vitest_1.afterAll)(() => __awaiter(void 0, void 0, void 0, function* () {
        yield mongoose_1.default.disconnect();
        yield mongoServer.stop();
    }));
    (0, vitest_1.it)('for any salahType with a stored SalahConfig, index 4 has stepKey "additional-surah" with rakats[] correctly merged', () => __awaiter(void 0, void 0, void 0, function* () {
        yield fc.assert(fc.asyncProperty(validSalahConfigArbitrary, (config) => __awaiter(void 0, void 0, void 0, function* () {
            yield namaz_model_1.SalahConfigModel.deleteMany({});
            // Pre-insert SalahConfig (per-rakat shape)
            yield namaz_model_1.SalahConfigModel.create({ salahType: config.salahType, rakats: config.rakats });
            const guide = yield namaz_service_1.NamazService.getPrayerGuide(config.salahType);
            (0, vitest_1.expect)(guide).toHaveLength(14);
            const additionalSurahStep = guide[4];
            (0, vitest_1.expect)(additionalSurahStep.stepKey).toBe('additional-surah');
            // rakats array must be present and have the same length as the config
            const rakats = additionalSurahStep.rakats;
            (0, vitest_1.expect)(Array.isArray(rakats)).toBe(true);
            (0, vitest_1.expect)(rakats).toHaveLength(config.rakats.length);
            // Each rakat entry must match the stored config
            for (const configRakat of config.rakats) {
                const matched = rakats.find((r) => r.rakat === configRakat.rakat);
                (0, vitest_1.expect)(matched).toBeDefined();
                (0, vitest_1.expect)(matched.surahName).toBe(configRakat.surahName);
                (0, vitest_1.expect)(matched.verses).toHaveLength(configRakat.verses.length);
                (0, vitest_1.expect)(matched.verses[0].arabicText).toBe(configRakat.verses[0].arabicText);
                (0, vitest_1.expect)(matched.verses[0].transliteration).toBe(configRakat.verses[0].transliteration);
                (0, vitest_1.expect)(matched.verses[0].translation).toBe(configRakat.verses[0].translation);
                (0, vitest_1.expect)(matched.verses[0].audioUrl).toBe(configRakat.verses[0].audioUrl);
            }
        })), { numRuns: 100 });
    }), 120000);
});
