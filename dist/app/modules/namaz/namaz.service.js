"use strict";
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
exports.NamazService = void 0;
const axios_1 = __importDefault(require("axios"));
const http_status_codes_1 = require("http-status-codes");
const ApiError_1 = __importDefault(require("../../../errors/ApiError"));
const namaz_model_1 = require("./namaz.model");
/**
 * Base URL for the islamic.app API (v1 — quran.com-compatible).
 *
 * Endpoints used:
 *   GET /v1/chapters                                  → list all 114 surahs
 *   GET /v1/chapters/{id}                             → single chapter metadata
 *   GET /v1/verses/by_chapter/{id}
 *       ?words=true&translations=22                   → full surah text + translation + word-by-word
 *
 * Translation ID 22 = Yusuf Ali (English) — widely recognised, freely available.
 * Word-by-word audio paths are relative to https://audio.qurancdn.com/
 */
const ISLAMIC_APP_BASE_URL = 'https://api.islamic.app/v1';
const TRANSLATION_ID = 22; // Yusuf Ali (English)
const AXIOS_TIMEOUT_MS = 10000;
// ── Public: proxy surah list ──────────────────────────────────────────────────
/**
 * Returns the list of all 114 surahs.
 * The raw `{ data: { chapters: [...] } }` envelope from islamic.app is
 * passed through unchanged so the frontend can access `data.chapters`.
 */
const getSurahList = () => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const response = yield axios_1.default.get(`${ISLAMIC_APP_BASE_URL}/chapters`, {
            timeout: AXIOS_TIMEOUT_MS,
        });
        return response.data;
    }
    catch (err) {
        if (err instanceof ApiError_1.default)
            throw err;
        throw new ApiError_1.default(http_status_codes_1.StatusCodes.BAD_GATEWAY, 'Islamic App API is currently unavailable');
    }
});
// ── Private: fetch full surah data for a single chapter ──────────────────────
const fetchSurahData = (surahNumber) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b, _c, _d;
    // ── 1. Chapter metadata (name) ───────────────────────────────────────────
    const chapterRes = yield axios_1.default.get(`https://api.quran.com/api/v4/chapters/${surahNumber}`, { timeout: AXIOS_TIMEOUT_MS });
    const chapter = (_a = chapterRes.data) === null || _a === void 0 ? void 0 : _a.chapter;
    const surahName = (_b = chapter === null || chapter === void 0 ? void 0 : chapter.name_simple) !== null && _b !== void 0 ? _b : `Surah ${surahNumber}`;
    // ── 2. Verses with words + translation + audio ───────────────────────────
    // 131 = Clear Quran Translation, 7 = Mishary Alafasy Audio
    const versesRes = yield axios_1.default.get(`https://api.quran.com/api/v4/verses/by_chapter/${surahNumber}`, {
        params: {
            words: true,
            translations: 131,
            audio: 7,
            fields: 'text_uthmani',
            per_page: 286, // max verses in any surah
        },
        timeout: AXIOS_TIMEOUT_MS,
    });
    const rawVerses = (_d = (_c = versesRes.data) === null || _c === void 0 ? void 0 : _c.verses) !== null && _d !== void 0 ? _d : [];
    // ── 3. Build verses array ─────────────────────────────────────────────────
    const verses = rawVerses.map((v) => {
        var _a, _b, _c, _d, _e;
        // Combine word transliterations to make the full verse transliteration
        const transliteration = ((_a = v.words) !== null && _a !== void 0 ? _a : [])
            .filter((w) => w.char_type_name === 'word')
            .map((w) => { var _a, _b; return ((_b = (_a = w.transliteration) === null || _a === void 0 ? void 0 : _a.text) !== null && _b !== void 0 ? _b : '').trim(); })
            .filter(Boolean)
            .join(' ');
        const translation = Array.isArray(v.translations) && v.translations.length > 0
            ? (_b = v.translations[0].text) === null || _b === void 0 ? void 0 : _b.replace(/<[^>]+>/g, '').trim()
            : ((_c = v.words) !== null && _c !== void 0 ? _c : [])
                .map((w) => { var _a; return (_a = w.translation) === null || _a === void 0 ? void 0 : _a.text; })
                .filter(Boolean)
                .join(' ');
        const audioUrl = ((_d = v.audio) === null || _d === void 0 ? void 0 : _d.url)
            ? `https://verses.quran.foundation/${v.audio.url}`
            : null;
        return {
            verseNumber: v.verse_number,
            verseKey: v.verse_key,
            arabicText: ((_e = v.text_uthmani) !== null && _e !== void 0 ? _e : '').trim(),
            transliteration,
            translation,
            audioUrl,
        };
    });
    return {
        surahName,
        verses,
    };
});
// ── Admin: upsert per-rakat salah config ─────────────────────────────────────
/**
 * Accepts an array of { rakat, surahNumber } entries.
 * For each entry, fetches full surah data from islamic.app, then upserts
 * the SalahConfig document for the given salahType.
 *
 * 502 guard: the entire fetch phase runs before any DB write. If any
 * external API call fails, the existing config document is left unchanged.
 */
const upsertSalahConfig = (salahType, rakats) => __awaiter(void 0, void 0, void 0, function* () {
    let rakatConfigs;
    try {
        rakatConfigs = yield Promise.all(rakats.map((_a) => __awaiter(void 0, [_a], void 0, function* ({ rakat, surahNumber }) {
            const surahData = yield fetchSurahData(surahNumber);
            return Object.assign({ rakat, surahNumber }, surahData);
        })));
    }
    catch (err) {
        if (err instanceof ApiError_1.default)
            throw err;
        throw new ApiError_1.default(http_status_codes_1.StatusCodes.BAD_GATEWAY, 'Islamic App API is currently unavailable');
    }
    // Sort by rakat number for deterministic storage
    rakatConfigs.sort((a, b) => a.rakat - b.rakat);
    const saved = yield namaz_model_1.SalahConfigModel.findOneAndUpdate({ salahType }, { $set: { rakats: rakatConfigs } }, { upsert: true, new: true, runValidators: true });
    return saved;
});
// ── Admin: get all salah configs ─────────────────────────────────────────────
const getAllSalahConfigs = () => __awaiter(void 0, void 0, void 0, function* () {
    return namaz_model_1.SalahConfigModel.find({});
});
// ── Helper: resolve audio url with base url if needed ───────────────────────
const resolveAudioUrl = (url, baseUrl) => {
    if (!url)
        return null;
    // External public CDNs (Quran foundation, EveryAyah, etc.) remain untouched
    if (url.includes('verses.quran.foundation') || url.includes('everyayah.com')) {
        return url;
    }
    const cleanBase = baseUrl ? baseUrl.replace(/\/+$/, '') : '';
    if (url.includes('cdn.syaapp.com/audio/')) {
        const relativePart = url.split('cdn.syaapp.com')[1]; // e.g. /audio/namaz/tashahhud.mp3
        return cleanBase ? `${cleanBase}${relativePart}` : url;
    }
    if (url.startsWith('/audio/')) {
        return cleanBase ? `${cleanBase}${url}` : url;
    }
    return url;
};
// ── Public: build prayer guide ───────────────────────────────────────────────
/**
 * Returns the 14-step prayer guide for the given salahType.
 *
 * The "additional-surah" placeholder step is replaced with the per-rakat
 * config from SalahConfig.rakats. If no config exists, the placeholder
 * returns rakats: [] so the frontend can gracefully show "not configured".
 */
const getPrayerGuide = (salahType, baseUrl) => __awaiter(void 0, void 0, void 0, function* () {
    const steps = yield namaz_model_1.PrayerStepModel.find({}).sort({ order: 1 }).lean();
    const config = yield namaz_model_1.SalahConfigModel.findOne({ salahType }).lean();
    return steps.map((step) => {
        var _a, _b, _c, _d;
        const resolvedStepAudio = resolveAudioUrl(step.audioUrl, baseUrl);
        const resolvedVerses = (_a = step.verses) === null || _a === void 0 ? void 0 : _a.map((v) => (Object.assign(Object.assign({}, v), { audioUrl: resolveAudioUrl(v.audioUrl, baseUrl) })));
        if (!step.isPlaceholder) {
            return Object.assign(Object.assign({}, step), { audioUrl: resolvedStepAudio, verses: resolvedVerses });
        }
        if (config && config.rakats.length > 0) {
            const resolvedRakats = config.rakats.map((r) => {
                var _a;
                return (Object.assign(Object.assign({}, r), { verses: (_a = r.verses) === null || _a === void 0 ? void 0 : _a.map((v) => (Object.assign(Object.assign({}, v), { audioUrl: resolveAudioUrl(v.audioUrl, baseUrl) }))) }));
            });
            return Object.assign(Object.assign({}, step), { audioUrl: resolvedStepAudio ||
                    ((_d = (_c = (_b = resolvedRakats[0]) === null || _b === void 0 ? void 0 : _b.verses) === null || _c === void 0 ? void 0 : _c[0]) === null || _d === void 0 ? void 0 : _d.audioUrl) ||
                    null, rakats: resolvedRakats });
        }
        return Object.assign(Object.assign({}, step), { audioUrl: resolvedStepAudio, rakats: [] });
    });
});
exports.NamazService = {
    getSurahList,
    fetchSurahData,
    upsertSalahConfig,
    getAllSalahConfigs,
    getPrayerGuide,
};
