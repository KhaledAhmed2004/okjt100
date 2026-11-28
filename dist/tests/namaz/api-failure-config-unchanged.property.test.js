"use strict";
// Feature: namaz-duwa, Property 6: External API failure leaves SalahConfig unchanged
// Validates: Requirements 2.6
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
const axios_1 = __importDefault(require("axios"));
const namaz_model_1 = require("../../app/modules/namaz/namaz.model");
const namaz_service_1 = require("../../app/modules/namaz/namaz.service");
const ApiError_1 = __importDefault(require("../../errors/ApiError"));
// Arbitrary for a single rakat entry
const rakatEntryArb = (rakat) => fc.record({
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
    }), { maxLength: 3 }),
});
// Arbitrary that generates a valid SalahConfig document (new per-rakat shape)
const validSalahConfigArbitrary = fc.record({
    salahType: fc.constantFrom('Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'),
    rakats: fc.tuple(rakatEntryArb(1), rakatEntryArb(2)).map(([r1, r2]) => [r1, r2]),
});
(0, vitest_1.describe)('Property 6: External API failure leaves SalahConfig unchanged', () => {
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
    (0, vitest_1.afterEach)(() => {
        vitest_1.vi.restoreAllMocks();
    });
    (0, vitest_1.it)('when axios throws, the existing SalahConfig document is unmodified and the service throws a 502 ApiError', () => __awaiter(void 0, void 0, void 0, function* () {
        yield fc.assert(fc.asyncProperty(validSalahConfigArbitrary, (seedConfig) => __awaiter(void 0, void 0, void 0, function* () {
            // Reset the collection for each property iteration
            yield namaz_model_1.SalahConfigModel.deleteMany({});
            // Pre-insert the generated SalahConfig directly into DB (bypass service)
            const { salahType, rakats } = seedConfig;
            yield namaz_model_1.SalahConfigModel.create({ salahType, rakats });
            // Snapshot the pre-existing document
            const docBefore = yield namaz_model_1.SalahConfigModel.findOne({ salahType }).lean();
            (0, vitest_1.expect)(docBefore).not.toBeNull();
            const originalRakatsJson = JSON.stringify(docBefore.rakats);
            // Mock axios.get to throw a network error
            vitest_1.vi.spyOn(axios_1.default, 'get').mockRejectedValue(new Error('Network error'));
            // Attempt upsert with a new rakats payload — it should fail before touching DB
            const newRakats = [{ rakat: 1, surahNumber: 50 }];
            let thrownError;
            try {
                yield namaz_service_1.NamazService.upsertSalahConfig(salahType, newRakats);
            }
            catch (err) {
                thrownError = err;
            }
            // Assert that a 502 ApiError was thrown
            (0, vitest_1.expect)(thrownError).toBeInstanceOf(ApiError_1.default);
            (0, vitest_1.expect)(thrownError.statusCode).toBe(502);
            // Fetch doc from DB and assert rakats are completely unchanged
            const docAfter = yield namaz_model_1.SalahConfigModel.findOne({ salahType }).lean();
            (0, vitest_1.expect)(docAfter).not.toBeNull();
            (0, vitest_1.expect)(JSON.stringify(docAfter.rakats)).toBe(originalRakatsJson);
            // Restore the mock after each iteration
            vitest_1.vi.restoreAllMocks();
        })), { numRuns: 100 });
    }), 120000);
});
