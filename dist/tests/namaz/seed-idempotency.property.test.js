"use strict";
// Feature: namaz-duwa, Property 1: Seed idempotency
// Validates: Requirements 1.2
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
/**
 * Replicates the seed logic from seed-namaz.ts (without the connect/disconnect
 * boilerplate) so we can call it multiple times inside a single test.
 */
function runSeedOnce() {
    return __awaiter(this, void 0, void 0, function* () {
        for (const step of seed_namaz_1.PRAYER_STEPS) {
            const op = {
                updateOne: {
                    filter: { stepKey: step.stepKey },
                    update: { $set: step },
                    upsert: true,
                },
            };
            try {
                yield namaz_model_1.PrayerStepModel.bulkWrite([op]);
            }
            catch (err) {
                console.error(`[test-seed] Failed to seed step: ${step.stepKey}`, err);
                // continue — mirrors real seed behaviour
            }
        }
    });
}
(0, vitest_1.describe)('Property 1: Seed idempotency', () => {
    let mongoServer;
    (0, vitest_1.beforeAll)(() => __awaiter(void 0, void 0, void 0, function* () {
        mongoServer = yield mongodb_memory_server_1.MongoMemoryServer.create();
        const uri = mongoServer.getUri();
        yield mongoose_1.default.connect(uri);
    }));
    (0, vitest_1.afterAll)(() => __awaiter(void 0, void 0, void 0, function* () {
        yield mongoose_1.default.disconnect();
        yield mongoServer.stop();
    }));
    // Wipe the collection before each property run so every iteration starts fresh
    (0, vitest_1.beforeEach)(() => __awaiter(void 0, void 0, void 0, function* () {
        yield namaz_model_1.PrayerStepModel.deleteMany({});
    }));
    (0, vitest_1.it)('running the seed N times [2, 20] always leaves exactly 14 PrayerStep documents with no duplicates', () => __awaiter(void 0, void 0, void 0, function* () {
        yield fc.assert(fc.asyncProperty(fc.integer({ min: 2, max: 20 }), (runCount) => __awaiter(void 0, void 0, void 0, function* () {
            // Reset to a clean state for each generated example
            yield namaz_model_1.PrayerStepModel.deleteMany({});
            // Run the seed runCount times
            for (let i = 0; i < runCount; i++) {
                yield runSeedOnce();
            }
            // Assert total count is exactly 14
            const totalCount = yield namaz_model_1.PrayerStepModel.countDocuments({});
            (0, vitest_1.expect)(totalCount).toBe(14);
            // Assert no duplicates by checking unique stepKeys
            const allSteps = yield namaz_model_1.PrayerStepModel.find({}, { stepKey: 1 }).lean();
            const stepKeys = allSteps.map((s) => s.stepKey);
            const uniqueKeys = new Set(stepKeys);
            (0, vitest_1.expect)(uniqueKeys.size).toBe(14);
            // Assert all 14 expected stepKeys are present
            const expectedKeys = seed_namaz_1.PRAYER_STEPS.map((s) => s.stepKey);
            for (const key of expectedKeys) {
                (0, vitest_1.expect)(uniqueKeys.has(key)).toBe(true);
            }
        })), { numRuns: 100 });
    }), 60000);
});
