"use strict";
// Feature: namaz-duwa, Property 3: Seed error resilience
// Validates: Requirements 1.4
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
Object.defineProperty(exports, "__esModule", { value: true });
const fc = __importStar(require("fast-check"));
const vitest_1 = require("vitest");
const seed_namaz_1 = require("../../scripts/seed-namaz");
const STEP_KEYS = seed_namaz_1.PRAYER_STEPS.map((s) => s.stepKey);
(0, vitest_1.describe)('Property 3: Seed error resilience', () => {
    (0, vitest_1.it)('for any subset of steps that fail to write, the remaining steps are present after the seed finishes', () => __awaiter(void 0, void 0, void 0, function* () {
        yield fc.assert(fc.asyncProperty(fc.subarray(STEP_KEYS), (failingKeys) => __awaiter(void 0, void 0, void 0, function* () {
            // In-memory store to track what was "written"
            const written = [];
            // Mock model: throws for any step in failingKeys, records the rest
            const mockModel = {
                bulkWrite: (ops) => __awaiter(void 0, void 0, void 0, function* () {
                    // Each call receives a single-element array per the seed loop
                    const op = ops[0];
                    const stepKey = op.updateOne.filter.stepKey;
                    if (failingKeys.includes(stepKey)) {
                        throw new Error(`Simulated write failure for step: ${stepKey}`);
                    }
                    written.push(stepKey);
                    return {};
                }),
            };
            // Run the seed with the mock model
            const succeeded = yield (0, seed_namaz_1.runSeed)(seed_namaz_1.PRAYER_STEPS, mockModel);
            // The steps that should have succeeded
            const expectedSucceeded = STEP_KEYS.filter((k) => !failingKeys.includes(k));
            // Every non-failing step must be in the succeeded array
            for (const key of expectedSucceeded) {
                (0, vitest_1.expect)(succeeded).toContain(key);
            }
            // The written store must also contain every non-failing step
            for (const key of expectedSucceeded) {
                (0, vitest_1.expect)(written).toContain(key);
            }
            // Failing steps must NOT appear in succeeded or written
            for (const key of failingKeys) {
                (0, vitest_1.expect)(succeeded).not.toContain(key);
                (0, vitest_1.expect)(written).not.toContain(key);
            }
            // Reset for next iteration
            written.length = 0;
        })), { numRuns: 100 });
    }), 30000);
});
