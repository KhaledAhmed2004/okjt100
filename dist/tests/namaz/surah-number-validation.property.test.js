"use strict";
// Feature: namaz-duwa, Property 4: surahNumber input validation
// Validates: Requirements 2.1, 2.8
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
const { upsertSalahConfigBodySchema } = namaz_validation_1.NamazValidation;
/**
 * Wraps a value in the shape the schema expects: { body: { surahNumber: value } }
 */
function buildInput(value) {
    return { body: { surahNumber: value } };
}
(0, vitest_1.describe)('Property 4: surahNumber input validation', () => {
    (0, vitest_1.it)('any integer outside [1, 114] is rejected by the schema (returns success: false)', () => {
        fc.assert(fc.property(fc.integer().filter(n => n < 1 || n > 114), (outOfRange) => {
            const result = upsertSalahConfigBodySchema.safeParse(buildInput(outOfRange));
            (0, vitest_1.expect)(result.success).toBe(false);
        }), { numRuns: 100 });
    });
    (0, vitest_1.it)('any string value for surahNumber is rejected by the schema (returns success: false)', () => {
        fc.assert(fc.property(fc.string(), (str) => {
            const result = upsertSalahConfigBodySchema.safeParse(buildInput(str));
            (0, vitest_1.expect)(result.success).toBe(false);
        }), { numRuns: 100 });
    });
    (0, vitest_1.it)('any non-integer float for surahNumber is rejected by the schema (returns success: false)', () => {
        fc.assert(fc.property(fc.float({ noNaN: true }).filter(n => !Number.isInteger(n)), (nonInteger) => {
            const result = upsertSalahConfigBodySchema.safeParse(buildInput(nonInteger));
            (0, vitest_1.expect)(result.success).toBe(false);
        }), { numRuns: 100 });
    });
    (0, vitest_1.it)('absent surahNumber (undefined) is rejected by the schema (returns success: false)', () => {
        const result = upsertSalahConfigBodySchema.safeParse({ body: {} });
        (0, vitest_1.expect)(result.success).toBe(false);
    });
    (0, vitest_1.it)('null surahNumber is rejected by the schema (returns success: false)', () => {
        const result = upsertSalahConfigBodySchema.safeParse(buildInput(null));
        (0, vitest_1.expect)(result.success).toBe(false);
    });
});
