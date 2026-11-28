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
exports.NamazController = void 0;
const http_status_codes_1 = require("http-status-codes");
const catchAsync_1 = __importDefault(require("../../../shared/catchAsync"));
const sendResponse_1 = __importDefault(require("../../../shared/sendResponse"));
const namaz_service_1 = require("./namaz.service");
const getSurahList = (0, catchAsync_1.default)((_req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const result = yield namaz_service_1.NamazService.getSurahList();
    (0, sendResponse_1.default)(res, {
        success: true,
        statusCode: http_status_codes_1.StatusCodes.OK,
        message: 'Surah list fetched successfully',
        data: result,
    });
}));
const upsertSalahConfig = (0, catchAsync_1.default)((req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { salahType } = req.params;
    const { rakats } = req.body;
    const result = yield namaz_service_1.NamazService.upsertSalahConfig(salahType, rakats);
    (0, sendResponse_1.default)(res, {
        success: true,
        statusCode: http_status_codes_1.StatusCodes.OK,
        message: 'Salah config saved successfully',
        data: result,
    });
}));
const getAllSalahConfigs = (0, catchAsync_1.default)((_req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const result = yield namaz_service_1.NamazService.getAllSalahConfigs();
    (0, sendResponse_1.default)(res, {
        success: true,
        statusCode: http_status_codes_1.StatusCodes.OK,
        message: 'Salah configs fetched successfully',
        data: result,
    });
}));
const getPrayerGuide = (0, catchAsync_1.default)((req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const { salahType } = req.params;
    const rawProto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    const protocol = Array.isArray(rawProto) ? rawProto[0] : String(rawProto).split(',')[0].trim();
    const host = req.get('host') || 'localhost:5002';
    const baseUrl = `${protocol}://${host}`;
    const result = yield namaz_service_1.NamazService.getPrayerGuide(salahType, baseUrl);
    (0, sendResponse_1.default)(res, {
        success: true,
        statusCode: http_status_codes_1.StatusCodes.OK,
        message: 'Prayer guide fetched successfully',
        data: result,
    });
}));
exports.NamazController = {
    getSurahList,
    upsertSalahConfig,
    getAllSalahConfigs,
    getPrayerGuide,
};
