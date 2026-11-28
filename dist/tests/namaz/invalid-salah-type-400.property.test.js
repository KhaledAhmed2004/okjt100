"use strict";
// Feature: namaz-duwa, Property 7: Invalid salahType path parameter returns 400 on all routes
// Validates: Requirements 2.7, 3.6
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
Object.defineProperty(exports, "__esModule", { value: true });
const fc = __importStar(require("fast-check"));
const vitest_1 = require("vitest");
const namaz_validation_1 = require("../../app/modules/namaz/namaz.validation");
const { salahTypeParamSchema } = namaz_validation_1.NamazValidation;
const VALID_SALAH_TYPES = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
/**
 * Wraps a salahType value in the shape the schema expects: { params: { salahType: value } }
 */
function buildInput(value) {
    return { params: { salahType: value } };
}
(0, vitest_1.describe)('Property 7: Invalid salahType path parameter returns 400 on all routes', () => {
    (0, vitest_1.it)('any string not in VALID_SALAH_TYPES is rejected by salahTypeParamSchema (returns success: false)', () => {
        fc.assert(fc.property(fc.string().filter(s => !VALID_SALAH_TYPES.includes(s)), (invalidType) => {
            const result = salahTypeParamSchema.safeParse(buildInput(invalidType));
            (0, vitest_1.expect)(result.success).toBe(false);
        }), { numRuns: 100 });
    });
});
