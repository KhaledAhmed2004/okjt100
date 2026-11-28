"use strict";
/**
 * Unit tests for NamazController handlers
 * Requirements: 2.1, 2.6, 2.12, 3.1, 3.5
 *
 * Strategy:
 *  - Build a minimal Express app that mounts NamazRoutes with the real
 *    validateRequest + globalErrorHandler middleware so that 400 validation
 *    paths are exercised end-to-end without a live DB or JWT.
 *  - Mock `auth` to call next() immediately for protected routes.
 *  - Mock `NamazService` with vi.mock for all four service functions.
 *  - Mock OpenTelemetry tracing used inside validateRequest so no OTel
 *    infrastructure is needed in the test environment.
 */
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
const express_1 = __importDefault(require("express"));
const supertest_1 = __importDefault(require("supertest"));
const vitest_1 = require("vitest");
const http_status_codes_1 = require("http-status-codes");
// ── Mock OpenTelemetry before importing anything that depends on it ────────────
vitest_1.vi.mock('@opentelemetry/api', () => {
    const noop = () => ({});
    const fakeSpan = {
        setAttribute: vitest_1.vi.fn(),
        addEvent: vitest_1.vi.fn(),
        recordException: vitest_1.vi.fn(),
        setStatus: vitest_1.vi.fn(),
        end: vitest_1.vi.fn(),
    };
    const fakeTracer = {
        startActiveSpan: vitest_1.vi.fn((_name, fn) => fn(fakeSpan)),
        startSpan: vitest_1.vi.fn(() => fakeSpan),
    };
    return {
        trace: { getTracer: vitest_1.vi.fn(() => fakeTracer) },
        context: { with: vitest_1.vi.fn((_ctx, fn) => fn()) },
        SpanStatusCode: { OK: 1, ERROR: 2 },
        diag: { setLogger: vitest_1.vi.fn() },
        DiagConsoleLogger: vitest_1.vi.fn(),
        DiagLogLevel: { ERROR: 'ERROR' },
    };
});
// ── Mock the auth middleware so protected routes don't need a real JWT ─────────
vitest_1.vi.mock('../../app/middlewares/auth', () => ({
    default: (..._roles) => (_req, _res, next) => next(),
}));
// ── Mock NamazService ─────────────────────────────────────────────────────────
vitest_1.vi.mock('../../app/modules/namaz/namaz.service', () => ({
    NamazService: {
        getSurahList: vitest_1.vi.fn(),
        upsertSalahConfig: vitest_1.vi.fn(),
        getAllSalahConfigs: vitest_1.vi.fn(),
        getPrayerGuide: vitest_1.vi.fn(),
    },
}));
// ── Now import modules that depend on the mocked ones ─────────────────────────
const namaz_route_1 = require("../../app/modules/namaz/namaz.route");
const namaz_service_1 = require("../../app/modules/namaz/namaz.service");
const globalErrorHandler_1 = __importDefault(require("../../app/middlewares/globalErrorHandler"));
const ApiError_1 = __importDefault(require("../../errors/ApiError"));
// ── Build a slim test app ─────────────────────────────────────────────────────
const buildApp = () => {
    const app = (0, express_1.default)();
    app.use(express_1.default.json());
    app.use('/namaz', namaz_route_1.NamazRoutes);
    app.use(globalErrorHandler_1.default);
    return app;
};
// ── Sample data fixtures ──────────────────────────────────────────────────────
const SAMPLE_SURAH_LIST = [
    { number: 1, name: 'Al-Fatihah' },
    { number: 2, name: 'Al-Baqarah' },
];
const SAMPLE_SALAH_CONFIG = {
    salahType: 'Fajr',
    rakats: [{
            rakat: 1,
            surahNumber: 1,
            surahName: 'Al-Fatihah',
            verses: [{
                    verseNumber: 1,
                    verseKey: '1:1',
                    arabicText: 'بِسْمِ اللَّهِ',
                    transliteration: 'Bismillah',
                    translation: 'In the name of Allah',
                    audioUrl: 'http://example.com/audio.mp3',
                }],
        }],
};
const VALID_RAKATS_BODY = { rakats: [{ rakat: 1, surahNumber: 1 }] };
const SAMPLE_PRAYER_GUIDE = Array.from({ length: 14 }, (_, i) => ({
    stepKey: `step-${i + 1}`,
    order: i + 1,
    stepName: `Step ${i + 1}`,
    arabicText: 'اللَّهُ أَكْبَرُ',
    transliteration: 'Allahu Akbar',
    translation: 'Allah is the Greatest',
    isPlaceholder: false,
}));
// ─────────────────────────────────────────────────────────────────────────────
// GET /namaz/surah-list — getSurahList
// ─────────────────────────────────────────────────────────────────────────────
(0, vitest_1.describe)('GET /namaz/surah-list — getSurahList', () => {
    (0, vitest_1.beforeEach)(() => {
        vitest_1.vi.resetAllMocks();
    });
    (0, vitest_1.it)('happy path: returns 200 with proxied surah list data', () => __awaiter(void 0, void 0, void 0, function* () {
        vitest_1.vi.mocked(namaz_service_1.NamazService.getSurahList).mockResolvedValueOnce(SAMPLE_SURAH_LIST);
        const app = buildApp();
        const res = yield (0, supertest_1.default)(app).get('/namaz/surah-list');
        (0, vitest_1.expect)(res.status).toBe(http_status_codes_1.StatusCodes.OK);
        (0, vitest_1.expect)(res.body.success).toBe(true);
        (0, vitest_1.expect)(res.body.message).toBe('Surah list fetched successfully');
        (0, vitest_1.expect)(res.body.data).toEqual(SAMPLE_SURAH_LIST);
        (0, vitest_1.expect)(namaz_service_1.NamazService.getSurahList).toHaveBeenCalledOnce();
    }));
    (0, vitest_1.it)('502 when NamazService.getSurahList throws an ApiError(502)', () => __awaiter(void 0, void 0, void 0, function* () {
        vitest_1.vi.mocked(namaz_service_1.NamazService.getSurahList).mockRejectedValueOnce(new ApiError_1.default(http_status_codes_1.StatusCodes.BAD_GATEWAY, 'Islamic App API is currently unavailable'));
        const app = buildApp();
        const res = yield (0, supertest_1.default)(app).get('/namaz/surah-list');
        (0, vitest_1.expect)(res.status).toBe(http_status_codes_1.StatusCodes.BAD_GATEWAY);
        (0, vitest_1.expect)(res.body.success).toBe(false);
        (0, vitest_1.expect)(res.body.message).toBe('Islamic App API is currently unavailable');
    }));
});
// ─────────────────────────────────────────────────────────────────────────────
// PUT /namaz/salah-config/:salahType — upsertSalahConfig
// ─────────────────────────────────────────────────────────────────────────────
(0, vitest_1.describe)('PUT /namaz/salah-config/:salahType — upsertSalahConfig', () => {
    (0, vitest_1.beforeEach)(() => {
        vitest_1.vi.resetAllMocks();
    });
    (0, vitest_1.it)('happy path: returns 200 with upserted config on valid salahType and body', () => __awaiter(void 0, void 0, void 0, function* () {
        vitest_1.vi.mocked(namaz_service_1.NamazService.upsertSalahConfig).mockResolvedValueOnce(SAMPLE_SALAH_CONFIG);
        const app = buildApp();
        const res = yield (0, supertest_1.default)(app)
            .put('/namaz/salah-config/Fajr')
            .send(VALID_RAKATS_BODY);
        (0, vitest_1.expect)(res.status).toBe(http_status_codes_1.StatusCodes.OK);
        (0, vitest_1.expect)(res.body.success).toBe(true);
        (0, vitest_1.expect)(res.body.message).toBe('Salah config saved successfully');
        (0, vitest_1.expect)(res.body.data.salahType).toBe('Fajr');
        (0, vitest_1.expect)(res.body.data.rakats[0].surahNumber).toBe(1);
        (0, vitest_1.expect)(namaz_service_1.NamazService.upsertSalahConfig).toHaveBeenCalledWith('Fajr', VALID_RAKATS_BODY.rakats);
    }));
    (0, vitest_1.it)('502 when NamazService.upsertSalahConfig throws an ApiError(502)', () => __awaiter(void 0, void 0, void 0, function* () {
        vitest_1.vi.mocked(namaz_service_1.NamazService.upsertSalahConfig).mockRejectedValueOnce(new ApiError_1.default(http_status_codes_1.StatusCodes.BAD_GATEWAY, 'Islamic App API is currently unavailable'));
        const app = buildApp();
        const res = yield (0, supertest_1.default)(app)
            .put('/namaz/salah-config/Dhuhr')
            .send({ rakats: [{ rakat: 1, surahNumber: 2 }] });
        (0, vitest_1.expect)(res.status).toBe(http_status_codes_1.StatusCodes.BAD_GATEWAY);
        (0, vitest_1.expect)(res.body.success).toBe(false);
        (0, vitest_1.expect)(res.body.message).toBe('Islamic App API is currently unavailable');
    }));
    (0, vitest_1.it)('400 on invalid salahType in path param', () => __awaiter(void 0, void 0, void 0, function* () {
        const app = buildApp();
        const res = yield (0, supertest_1.default)(app)
            .put('/namaz/salah-config/InvalidType')
            .send(VALID_RAKATS_BODY);
        (0, vitest_1.expect)(res.status).toBe(http_status_codes_1.StatusCodes.BAD_REQUEST);
        (0, vitest_1.expect)(res.body.success).toBe(false);
        (0, vitest_1.expect)(namaz_service_1.NamazService.upsertSalahConfig).not.toHaveBeenCalled();
    }));
    (0, vitest_1.it)('400 on missing rakats in body', () => __awaiter(void 0, void 0, void 0, function* () {
        const app = buildApp();
        const res = yield (0, supertest_1.default)(app)
            .put('/namaz/salah-config/Fajr')
            .send({});
        (0, vitest_1.expect)(res.status).toBe(http_status_codes_1.StatusCodes.BAD_REQUEST);
        (0, vitest_1.expect)(res.body.success).toBe(false);
        (0, vitest_1.expect)(namaz_service_1.NamazService.upsertSalahConfig).not.toHaveBeenCalled();
    }));
    (0, vitest_1.it)('400 on empty rakats array', () => __awaiter(void 0, void 0, void 0, function* () {
        const app = buildApp();
        const res = yield (0, supertest_1.default)(app)
            .put('/namaz/salah-config/Asr')
            .send({ rakats: [] });
        (0, vitest_1.expect)(res.status).toBe(http_status_codes_1.StatusCodes.BAD_REQUEST);
        (0, vitest_1.expect)(res.body.success).toBe(false);
        (0, vitest_1.expect)(namaz_service_1.NamazService.upsertSalahConfig).not.toHaveBeenCalled();
    }));
    (0, vitest_1.it)('400 on surahNumber out of range (> 114)', () => __awaiter(void 0, void 0, void 0, function* () {
        const app = buildApp();
        const res = yield (0, supertest_1.default)(app)
            .put('/namaz/salah-config/Asr')
            .send({ rakats: [{ rakat: 1, surahNumber: 200 }] });
        (0, vitest_1.expect)(res.status).toBe(http_status_codes_1.StatusCodes.BAD_REQUEST);
        (0, vitest_1.expect)(res.body.success).toBe(false);
        (0, vitest_1.expect)(namaz_service_1.NamazService.upsertSalahConfig).not.toHaveBeenCalled();
    }));
    (0, vitest_1.it)('400 on duplicate rakat numbers', () => __awaiter(void 0, void 0, void 0, function* () {
        const app = buildApp();
        const res = yield (0, supertest_1.default)(app)
            .put('/namaz/salah-config/Maghrib')
            .send({ rakats: [{ rakat: 1, surahNumber: 112 }, { rakat: 1, surahNumber: 108 }] });
        (0, vitest_1.expect)(res.status).toBe(http_status_codes_1.StatusCodes.BAD_REQUEST);
        (0, vitest_1.expect)(res.body.success).toBe(false);
        (0, vitest_1.expect)(namaz_service_1.NamazService.upsertSalahConfig).not.toHaveBeenCalled();
    }));
});
// ─────────────────────────────────────────────────────────────────────────────
// GET /namaz/salah-config — getAllSalahConfigs
// ─────────────────────────────────────────────────────────────────────────────
(0, vitest_1.describe)('GET /namaz/salah-config — getAllSalahConfigs', () => {
    (0, vitest_1.beforeEach)(() => {
        vitest_1.vi.resetAllMocks();
    });
    (0, vitest_1.it)('returns 200 with the array of salah configs', () => __awaiter(void 0, void 0, void 0, function* () {
        vitest_1.vi.mocked(namaz_service_1.NamazService.getAllSalahConfigs).mockResolvedValueOnce([
            SAMPLE_SALAH_CONFIG,
        ]);
        const app = buildApp();
        const res = yield (0, supertest_1.default)(app).get('/namaz/salah-config');
        (0, vitest_1.expect)(res.status).toBe(http_status_codes_1.StatusCodes.OK);
        (0, vitest_1.expect)(res.body.success).toBe(true);
        (0, vitest_1.expect)(res.body.message).toBe('Salah configs fetched successfully');
        (0, vitest_1.expect)(Array.isArray(res.body.data)).toBe(true);
        (0, vitest_1.expect)(res.body.data).toHaveLength(1);
        (0, vitest_1.expect)(namaz_service_1.NamazService.getAllSalahConfigs).toHaveBeenCalledOnce();
    }));
    (0, vitest_1.it)('returns 200 with an empty array when no configs exist', () => __awaiter(void 0, void 0, void 0, function* () {
        vitest_1.vi.mocked(namaz_service_1.NamazService.getAllSalahConfigs).mockResolvedValueOnce([]);
        const app = buildApp();
        const res = yield (0, supertest_1.default)(app).get('/namaz/salah-config');
        (0, vitest_1.expect)(res.status).toBe(http_status_codes_1.StatusCodes.OK);
        (0, vitest_1.expect)(res.body.success).toBe(true);
        (0, vitest_1.expect)(Array.isArray(res.body.data)).toBe(true);
        (0, vitest_1.expect)(res.body.data).toHaveLength(0);
    }));
});
// ─────────────────────────────────────────────────────────────────────────────
// GET /namaz/guide/:salahType — getPrayerGuide
// ─────────────────────────────────────────────────────────────────────────────
(0, vitest_1.describe)('GET /namaz/guide/:salahType — getPrayerGuide', () => {
    (0, vitest_1.beforeEach)(() => {
        vitest_1.vi.resetAllMocks();
    });
    (0, vitest_1.it)('happy path: returns 200 with 14-step guide for a valid salahType', () => __awaiter(void 0, void 0, void 0, function* () {
        vitest_1.vi.mocked(namaz_service_1.NamazService.getPrayerGuide).mockResolvedValueOnce(SAMPLE_PRAYER_GUIDE);
        const app = buildApp();
        const res = yield (0, supertest_1.default)(app).get('/namaz/guide/Isha');
        (0, vitest_1.expect)(res.status).toBe(http_status_codes_1.StatusCodes.OK);
        (0, vitest_1.expect)(res.body.success).toBe(true);
        (0, vitest_1.expect)(res.body.message).toBe('Prayer guide fetched successfully');
        (0, vitest_1.expect)(Array.isArray(res.body.data)).toBe(true);
        (0, vitest_1.expect)(res.body.data).toHaveLength(14);
        (0, vitest_1.expect)(namaz_service_1.NamazService.getPrayerGuide).toHaveBeenCalledWith('Isha', vitest_1.expect.any(String));
    }));
    (0, vitest_1.it)('400 on invalid salahType in path param', () => __awaiter(void 0, void 0, void 0, function* () {
        const app = buildApp();
        const res = yield (0, supertest_1.default)(app).get('/namaz/guide/Friday');
        (0, vitest_1.expect)(res.status).toBe(http_status_codes_1.StatusCodes.BAD_REQUEST);
        (0, vitest_1.expect)(res.body.success).toBe(false);
        // Validation message lists valid values
        (0, vitest_1.expect)(res.body.message).toBe('Validation Error');
        // Service should NOT have been reached
        (0, vitest_1.expect)(namaz_service_1.NamazService.getPrayerGuide).not.toHaveBeenCalled();
    }));
    (0, vitest_1.it)('valid salahTypes pass validation and reach the service', () => __awaiter(void 0, void 0, void 0, function* () {
        const validTypes = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
        for (const salahType of validTypes) {
            vitest_1.vi.mocked(namaz_service_1.NamazService.getPrayerGuide).mockResolvedValueOnce(SAMPLE_PRAYER_GUIDE);
            const app = buildApp();
            const res = yield (0, supertest_1.default)(app).get(`/namaz/guide/${salahType}`);
            (0, vitest_1.expect)(res.status).toBe(http_status_codes_1.StatusCodes.OK);
            (0, vitest_1.expect)(res.body.success).toBe(true);
        }
        (0, vitest_1.expect)(namaz_service_1.NamazService.getPrayerGuide).toHaveBeenCalledTimes(5);
    }));
    (0, vitest_1.it)('supports direct /namaz/:salahType path without /guide/ prefix', () => __awaiter(void 0, void 0, void 0, function* () {
        vitest_1.vi.mocked(namaz_service_1.NamazService.getPrayerGuide).mockResolvedValueOnce(SAMPLE_PRAYER_GUIDE);
        const app = buildApp();
        const res = yield (0, supertest_1.default)(app).get('/namaz/Fajr');
        (0, vitest_1.expect)(res.status).toBe(http_status_codes_1.StatusCodes.OK);
        (0, vitest_1.expect)(res.body.success).toBe(true);
        (0, vitest_1.expect)(res.body.data).toHaveLength(14);
        (0, vitest_1.expect)(namaz_service_1.NamazService.getPrayerGuide).toHaveBeenCalledWith('Fajr', vitest_1.expect.any(String));
    }));
});
