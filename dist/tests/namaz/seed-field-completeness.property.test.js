"use strict";
// Feature: namaz-duwa, Property 2: Seed field completeness
// Validates: Requirements 1.3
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
(0, vitest_1.describe)('Property 2: Seed field completeness', () => {
    let mongoServer;
    (0, vitest_1.beforeAll)(() => __awaiter(void 0, void 0, void 0, function* () {
        mongoServer = yield mongodb_memory_server_1.MongoMemoryServer.create();
        const uri = mongoServer.getUri();
        yield mongoose_1.default.connect(uri);
        // Seed once before running all property iterations — the property only
        // needs to verify DB state after a single seed, not re-seed per iteration.
        const model = {
            bulkWrite: (ops) => namaz_model_1.PrayerStepModel.bulkWrite(ops),
        };
        yield (0, seed_namaz_1.runSeed)(seed_namaz_1.PRAYER_STEPS, model);
    }));
    (0, vitest_1.afterAll)(() => __awaiter(void 0, void 0, void 0, function* () {
        yield mongoose_1.default.disconnect();
        yield mongoServer.stop();
    }));
    (0, vitest_1.it)('for any non-placeholder PrayerStep after seeding, arabicText, transliteration, and translation are non-empty strings', () => __awaiter(void 0, void 0, void 0, function* () {
        const nonPlaceholderSteps = seed_namaz_1.PRAYER_STEPS.filter((s) => !s.isPlaceholder);
        yield fc.assert(fc.asyncProperty(fc.constantFrom(...nonPlaceholderSteps), (seedStep) => __awaiter(void 0, void 0, void 0, function* () {
            // Fetch the corresponding document from the DB
            const dbStep = yield namaz_model_1.PrayerStepModel.findOne({ stepKey: seedStep.stepKey }).lean();
            (0, vitest_1.expect)(dbStep).not.toBeNull();
            // arabicText must be a non-empty string
            (0, vitest_1.expect)(typeof dbStep.arabicText).toBe('string');
            (0, vitest_1.expect)(dbStep.arabicText.trim().length).toBeGreaterThan(0);
            // transliteration must be a non-empty string
            (0, vitest_1.expect)(typeof dbStep.transliteration).toBe('string');
            (0, vitest_1.expect)(dbStep.transliteration.trim().length).toBeGreaterThan(0);
            // translation must be a non-empty string
            (0, vitest_1.expect)(typeof dbStep.translation).toBe('string');
            (0, vitest_1.expect)(dbStep.translation.trim().length).toBeGreaterThan(0);
        })), { numRuns: 100 });
    }), 60000);
});
