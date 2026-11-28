"use strict";
// Feature: namaz-duwa, Property 10: Missing SalahConfig falls back gracefully
// Validates: Requirements 3.5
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
(0, vitest_1.describe)('Property 10: Missing SalahConfig falls back gracefully', () => {
    let mongoServer;
    (0, vitest_1.beforeAll)(() => __awaiter(void 0, void 0, void 0, function* () {
        mongoServer = yield mongodb_memory_server_1.MongoMemoryServer.create();
        yield mongoose_1.default.connect(mongoServer.getUri());
        // Seed all 14 PrayerStep documents — no SalahConfig is inserted
        for (const step of seed_namaz_1.PRAYER_STEPS) {
            yield namaz_model_1.PrayerStepModel.bulkWrite([{
                    updateOne: { filter: { stepKey: step.stepKey }, update: { $set: step }, upsert: true },
                }]);
        }
    }));
    (0, vitest_1.afterAll)(() => __awaiter(void 0, void 0, void 0, function* () {
        yield mongoose_1.default.disconnect();
        yield mongoServer.stop();
    }));
    (0, vitest_1.it)('for any salahType with no SalahConfig, getPrayerGuide returns 14 steps with rakats:[] on additional-surah', () => __awaiter(void 0, void 0, void 0, function* () {
        yield fc.assert(fc.asyncProperty(fc.constantFrom('Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'), (salahType) => __awaiter(void 0, void 0, void 0, function* () {
            // Guarantee no SalahConfig exists
            yield namaz_model_1.SalahConfigModel.deleteMany({});
            // Must not throw
            const guide = yield namaz_service_1.NamazService.getPrayerGuide(salahType);
            // Exactly 14 steps returned
            (0, vitest_1.expect)(guide).toHaveLength(14);
            // Find the placeholder (additional-surah) step
            const placeholderStep = guide.find((step) => step.isPlaceholder === true);
            (0, vitest_1.expect)(placeholderStep).toBeDefined();
            (0, vitest_1.expect)(placeholderStep.stepKey).toBe('additional-surah');
            // rakats must be an empty array (new per-rakat interface)
            (0, vitest_1.expect)(Array.isArray(placeholderStep.rakats)).toBe(true);
            (0, vitest_1.expect)(placeholderStep.rakats).toHaveLength(0);
        })), { numRuns: 100 });
    }), 60000);
});
