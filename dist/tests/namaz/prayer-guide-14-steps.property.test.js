"use strict";
// Feature: namaz-duwa, Property 8: Prayer guide returns 14 ordered steps with all required fields
// Validates: Requirements 3.2, 3.7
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
(0, vitest_1.describe)('Property 8: Prayer guide returns 14 ordered steps with all required fields', () => {
    let mongoServer;
    (0, vitest_1.beforeAll)(() => __awaiter(void 0, void 0, void 0, function* () {
        mongoServer = yield mongodb_memory_server_1.MongoMemoryServer.create();
        const uri = mongoServer.getUri();
        yield mongoose_1.default.connect(uri);
        // Seed all 14 PrayerStep documents once before property runs
        for (const step of seed_namaz_1.PRAYER_STEPS) {
            yield namaz_model_1.PrayerStepModel.bulkWrite([
                {
                    updateOne: {
                        filter: { stepKey: step.stepKey },
                        update: { $set: step },
                        upsert: true,
                    },
                },
            ]);
        }
    }));
    (0, vitest_1.afterAll)(() => __awaiter(void 0, void 0, void 0, function* () {
        yield mongoose_1.default.disconnect();
        yield mongoServer.stop();
    }));
    (0, vitest_1.it)('for any valid salahType, getPrayerGuide returns exactly 14 ordered steps with all required fields', () => __awaiter(void 0, void 0, void 0, function* () {
        yield fc.assert(fc.asyncProperty(fc.constantFrom('Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'), (salahType) => __awaiter(void 0, void 0, void 0, function* () {
            const guide = yield namaz_service_1.NamazService.getPrayerGuide(salahType);
            // Assert exactly 14 steps are returned
            (0, vitest_1.expect)(guide).toHaveLength(14);
            // Assert steps are ordered 1–14
            for (let i = 0; i < guide.length; i++) {
                (0, vitest_1.expect)(guide[i].order).toBe(i + 1);
            }
            // Assert every step has all required fields
            for (const step of guide) {
                (0, vitest_1.expect)(step).toHaveProperty('stepKey');
                (0, vitest_1.expect)(typeof step.stepKey).toBe('string');
                (0, vitest_1.expect)(step.stepKey.length).toBeGreaterThan(0);
                (0, vitest_1.expect)(step).toHaveProperty('stepName');
                (0, vitest_1.expect)(typeof step.stepName).toBe('string');
                (0, vitest_1.expect)(step.stepName.length).toBeGreaterThan(0);
                (0, vitest_1.expect)(step).toHaveProperty('arabicText');
                (0, vitest_1.expect)(typeof step.arabicText).toBe('string');
                (0, vitest_1.expect)(step).toHaveProperty('transliteration');
                (0, vitest_1.expect)(typeof step.transliteration).toBe('string');
                (0, vitest_1.expect)(step).toHaveProperty('translation');
                (0, vitest_1.expect)(typeof step.translation).toBe('string');
            }
        })), { numRuns: 100 });
    }), 60000);
});
