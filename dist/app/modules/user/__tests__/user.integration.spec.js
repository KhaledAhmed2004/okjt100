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
const vitest_1 = require("vitest");
const mongoose_1 = __importDefault(require("mongoose"));
const mongodb_memory_server_1 = require("mongodb-memory-server");
const user_validation_1 = require("../user.validation");
// ── Mocks (must come before any local imports) ────────────────────────────────
// emailHelper.enqueue — sends real emails in production; we never want that
// in a test environment, so stub it to a no-op.
vitest_1.vi.mock('../../../helpers/emailHelper', () => ({
    emailHelper: {
        enqueue: vitest_1.vi.fn().mockResolvedValue(undefined),
    },
}));
// sendVerificationOTP is called by resendVerifyEmail; suppress it too so
// none of our setup helpers accidentally try to open a mailer connection.
vitest_1.vi.mock('../../../helpers/authHelpers', () => ({
    sendVerificationOTP: vitest_1.vi.fn().mockResolvedValue(undefined),
}));
// config — override only the values that the AuthService reads at runtime
// so JWT signing actually works in a test environment without a real .env file.
vitest_1.vi.mock('../../../config', () => ({
    default: {
        jwt: {
            jwt_secret: 'test-secret-jummah-integration',
            jwt_expire_in: '1h',
            jwt_refresh_secret: 'test-refresh-secret-jummah',
            jwt_refresh_expire_in: '7d',
        },
        bcrypt_salt_rounds: '10',
    },
}));
// ── Imports (must come AFTER vi.mock blocks) ──────────────────────────────────
const auth_service_1 = require("../../auth/auth.service");
const user_model_1 = require("../user.model");
const user_1 = require("../../../../enums/user");
const auth_constants_1 = require("../../../../config/auth.constants");
// ── Shared test state ─────────────────────────────────────────────────────────
let replSet;
// ── Lifecycle ─────────────────────────────────────────────────────────────────
(0, vitest_1.beforeAll)(() => __awaiter(void 0, void 0, void 0, function* () {
    replSet = yield mongodb_memory_server_1.MongoMemoryReplSet.create({ replSet: { count: 1 } });
    yield mongoose_1.default.connect(replSet.getUri());
}));
(0, vitest_1.afterAll)(() => __awaiter(void 0, void 0, void 0, function* () {
    yield mongoose_1.default.disconnect();
    yield replSet.stop();
}));
(0, vitest_1.beforeEach)(() => __awaiter(void 0, void 0, void 0, function* () {
    yield user_model_1.User.deleteMany({});
    vitest_1.vi.clearAllMocks();
}));
// ── Helpers ───────────────────────────────────────────────────────────────────
/**
 * Directly inserts a JUMMAH user into the DB with a live OTP so we can
 * call verifyEmailToDB without going through the HTTP registration flow.
 * This mirrors how the connection tests create users — directly via the model.
 */
function createJummahWithOtp(suffix) {
    return __awaiter(this, void 0, void 0, function* () {
        const tag = suffix !== null && suffix !== void 0 ? suffix : `${Date.now()}-${Math.random()}`;
        const otp = '123456';
        const user = yield user_model_1.User.create({
            name: `Jummah User ${tag}`,
            role: user_1.USER_ROLES.JUMMAH,
            email: `jummah-${tag}@example.com`,
            password: 'Password@123',
            dateOfBirth: new Date('1995-06-15'),
            profileImage: '/default-avatar.svg',
            status: user_1.USER_STATUS.PENDING,
            isVerified: false,
            // Embedded OTP — mirroring what sendVerificationOTP writes to the DB
            authentication: {
                oneTimeCode: otp,
                expireAt: new Date(Date.now() + auth_constants_1.OTP_TTL_MS),
                isResetPassword: false,
            },
        });
        return { user, otp };
    });
}
/**
 * Directly inserts a BROTHER user into the DB with a live OTP.
 * Includes the full set of fields that BROTHER / SISTER require.
 */
function createBrotherWithOtp(suffix) {
    return __awaiter(this, void 0, void 0, function* () {
        const tag = suffix !== null && suffix !== void 0 ? suffix : `${Date.now()}-${Math.random()}`;
        const otp = '654321';
        const user = yield user_model_1.User.create({
            name: `Brother User ${tag}`,
            role: user_1.USER_ROLES.BROTHER,
            email: `brother-${tag}@example.com`,
            password: 'Password@123',
            dateOfBirth: new Date('1992-03-10'),
            revertDate: new Date('2018-01-01'),
            profileImage: '/default-avatar.svg',
            verificationImage: 'https://example.com/img.jpg',
            verificationVideo: 'https://example.com/vid.mp4',
            status: user_1.USER_STATUS.PENDING,
            isVerified: false,
            authentication: {
                oneTimeCode: otp,
                expireAt: new Date(Date.now() + auth_constants_1.OTP_TTL_MS),
                isResetPassword: false,
            },
        });
        return { user, otp };
    });
}
/**
 * Directly inserts a SISTER user into the DB with a live OTP.
 */
function createSisterWithOtp(suffix) {
    return __awaiter(this, void 0, void 0, function* () {
        const tag = suffix !== null && suffix !== void 0 ? suffix : `${Date.now()}-${Math.random()}`;
        const otp = '789012';
        const user = yield user_model_1.User.create({
            name: `Sister User ${tag}`,
            role: user_1.USER_ROLES.SISTER,
            email: `sister-${tag}@example.com`,
            password: 'Password@123',
            dateOfBirth: new Date('1998-11-20'),
            revertDate: new Date('2019-06-15'),
            profileImage: '/default-avatar.svg',
            verificationImage: 'https://example.com/sis-img.jpg',
            verificationVideo: 'https://example.com/sis-vid.mp4',
            status: user_1.USER_STATUS.PENDING,
            isVerified: false,
            authentication: {
                oneTimeCode: otp,
                expireAt: new Date(Date.now() + auth_constants_1.OTP_TTL_MS),
                isResetPassword: false,
            },
        });
        return { user, otp };
    });
}
// ── Tests ─────────────────────────────────────────────────────────────────────
(0, vitest_1.describe)('User Role Integration — JUMMAH vs BROTHER/SISTER', () => {
    // ── 1. Mongoose Schema Validation ──────────────────────────────────────────
    (0, vitest_1.describe)('Mongoose Schema Validators', () => {
        (0, vitest_1.it)('JUMMAH: successfully creates a user with only name, email, password, and dateOfBirth', () => __awaiter(void 0, void 0, void 0, function* () {
            const user = yield user_model_1.User.create({
                name: 'Valid Jummah',
                role: user_1.USER_ROLES.JUMMAH,
                email: 'valid-jummah@example.com',
                password: 'Password@123',
                dateOfBirth: new Date('1998-05-10'),
                profileImage: '/default-avatar.svg',
            });
            console.log('--- JUMMAH schema creation ---\n', JSON.stringify({
                role: user.role,
                status: user.status,
                isVerified: user.isVerified,
            }, null, 2));
            (0, vitest_1.expect)(user.role).toBe(user_1.USER_ROLES.JUMMAH);
            (0, vitest_1.expect)(user.status).toBe(user_1.USER_STATUS.PENDING);
            (0, vitest_1.expect)(user.isVerified).toBe(false);
            // These fields must NOT be present/required for JUMMAH
            (0, vitest_1.expect)(user.revertDate).toBeUndefined();
            (0, vitest_1.expect)(user.verificationImage).toBeUndefined();
            (0, vitest_1.expect)(user.verificationVideo).toBeUndefined();
        }));
        (0, vitest_1.it)('JUMMAH: rejects creation when dateOfBirth is missing', () => __awaiter(void 0, void 0, void 0, function* () {
            yield (0, vitest_1.expect)(user_model_1.User.create({
                name: 'Missing DOB Jummah',
                role: user_1.USER_ROLES.JUMMAH,
                email: 'nodob-jummah@example.com',
                password: 'Password@123',
                profileImage: '/default-avatar.svg',
                // dateOfBirth intentionally omitted
            })).rejects.toThrow(/dateOfBirth|Path `dateOfBirth` is required/i);
        }));
        (0, vitest_1.it)('BROTHER: successfully creates a user with all required fields', () => __awaiter(void 0, void 0, void 0, function* () {
            const user = yield user_model_1.User.create({
                name: 'Valid Brother',
                role: user_1.USER_ROLES.BROTHER,
                email: 'valid-brother@example.com',
                password: 'Password@123',
                dateOfBirth: new Date('1993-08-25'),
                revertDate: new Date('2017-12-01'),
                profileImage: '/default-avatar.svg',
                verificationImage: 'https://example.com/bro-img.jpg',
                verificationVideo: 'https://example.com/bro-vid.mp4',
            });
            (0, vitest_1.expect)(user.role).toBe(user_1.USER_ROLES.BROTHER);
            (0, vitest_1.expect)(user.revertDate).toBeDefined();
            (0, vitest_1.expect)(user.verificationImage).toBeDefined();
            (0, vitest_1.expect)(user.verificationVideo).toBeDefined();
        }));
        (0, vitest_1.it)('BROTHER: rejects creation when revertDate is missing', () => __awaiter(void 0, void 0, void 0, function* () {
            yield (0, vitest_1.expect)(user_model_1.User.create({
                name: 'No RevertDate Brother',
                role: user_1.USER_ROLES.BROTHER,
                email: 'no-revert-brother@example.com',
                password: 'Password@123',
                dateOfBirth: new Date('1993-08-25'),
                profileImage: '/default-avatar.svg',
                verificationImage: 'https://example.com/img.jpg',
                verificationVideo: 'https://example.com/vid.mp4',
                // revertDate intentionally omitted
            })).rejects.toThrow(/revertDate|Path `revertDate` is required/i);
        }));
        (0, vitest_1.it)('BROTHER: successfully creates a user with only verificationImage', () => __awaiter(void 0, void 0, void 0, function* () {
            const user = yield user_model_1.User.create({
                name: 'Only Img Brother',
                role: user_1.USER_ROLES.BROTHER,
                email: 'only-img-brother@example.com',
                password: 'Password@123',
                dateOfBirth: new Date('1993-08-25'),
                revertDate: new Date('2017-01-01'),
                profileImage: '/default-avatar.svg',
                verificationImage: 'https://example.com/img.jpg',
                // verificationVideo intentionally omitted
            });
            (0, vitest_1.expect)(user.role).toBe(user_1.USER_ROLES.BROTHER);
            (0, vitest_1.expect)(user.verificationImage).toBeDefined();
            (0, vitest_1.expect)(user.verificationVideo).toBeUndefined();
        }));
        (0, vitest_1.it)('BROTHER: successfully creates a user with only verificationVideo', () => __awaiter(void 0, void 0, void 0, function* () {
            const user = yield user_model_1.User.create({
                name: 'Only Vid Brother',
                role: user_1.USER_ROLES.BROTHER,
                email: 'only-vid-brother@example.com',
                password: 'Password@123',
                dateOfBirth: new Date('1993-08-25'),
                revertDate: new Date('2017-01-01'),
                profileImage: '/default-avatar.svg',
                verificationVideo: 'https://example.com/vid.mp4',
                // verificationImage intentionally omitted
            });
            (0, vitest_1.expect)(user.role).toBe(user_1.USER_ROLES.BROTHER);
            (0, vitest_1.expect)(user.verificationVideo).toBeDefined();
            (0, vitest_1.expect)(user.verificationImage).toBeUndefined();
        }));
        (0, vitest_1.it)('BROTHER: rejects creation when both verificationImage and verificationVideo are missing', () => __awaiter(void 0, void 0, void 0, function* () {
            yield (0, vitest_1.expect)(user_model_1.User.create({
                name: 'No Verification Brother',
                role: user_1.USER_ROLES.BROTHER,
                email: 'no-verification-brother@example.com',
                password: 'Password@123',
                dateOfBirth: new Date('1993-08-25'),
                revertDate: new Date('2017-01-01'),
                profileImage: '/default-avatar.svg',
                // both verificationImage and verificationVideo intentionally omitted
            })).rejects.toThrow(/Either verificationImage or verificationVideo is required/i);
        }));
        (0, vitest_1.it)('SISTER: rejects creation when revertDate is missing', () => __awaiter(void 0, void 0, void 0, function* () {
            yield (0, vitest_1.expect)(user_model_1.User.create({
                name: 'No RevertDate Sister',
                role: user_1.USER_ROLES.SISTER,
                email: 'no-revert-sister@example.com',
                password: 'Password@123',
                dateOfBirth: new Date('1997-03-15'),
                profileImage: '/default-avatar.svg',
                verificationImage: 'https://example.com/sis-img.jpg',
                verificationVideo: 'https://example.com/sis-vid.mp4',
                // revertDate intentionally omitted
            })).rejects.toThrow(/revertDate|Path `revertDate` is required/i);
        }));
    });
    // ── 2. JUMMAH Email Verification → Auto-Activation + Auto-Login ────────────
    (0, vitest_1.describe)('verifyEmailToDB — JUMMAH (auto-activate + auto-login)', () => {
        (0, vitest_1.it)('sets status to ACTIVE and returns tokens immediately upon OTP verification', () => __awaiter(void 0, void 0, void 0, function* () {
            var _a, _b, _c;
            const { user, otp } = yield createJummahWithOtp('verify-active');
            const result = yield auth_service_1.AuthService.verifyEmailToDB({
                email: user.email,
                otp,
            });
            console.log('--- JUMMAH verifyEmail Response ---\n', JSON.stringify(result, null, 2));
            // Must return auth tokens (auto-login)
            (0, vitest_1.expect)(result.tokens).toBeDefined();
            (0, vitest_1.expect)(result.tokens).not.toBeNull();
            (0, vitest_1.expect)((_a = result.tokens) === null || _a === void 0 ? void 0 : _a.accessToken).toBeDefined();
            (0, vitest_1.expect)((_b = result.tokens) === null || _b === void 0 ? void 0 : _b.refreshToken).toBeDefined();
            // Confirm the DB record was updated correctly
            const updatedUser = yield user_model_1.User.findById(user._id);
            (0, vitest_1.expect)(updatedUser === null || updatedUser === void 0 ? void 0 : updatedUser.isVerified).toBe(true);
            (0, vitest_1.expect)(updatedUser === null || updatedUser === void 0 ? void 0 : updatedUser.status).toBe(user_1.USER_STATUS.ACTIVE);
            // OTP must be cleared from DB (single-use)
            const withAuth = yield user_model_1.User.findById(user._id).select('+authentication');
            (0, vitest_1.expect)((_c = withAuth.authentication) === null || _c === void 0 ? void 0 : _c.oneTimeCode).toBeNull();
        }));
        (0, vitest_1.it)('does NOT return "pending admin approval" message for JUMMAH', () => __awaiter(void 0, void 0, void 0, function* () {
            const { user, otp } = yield createJummahWithOtp('no-admin-msg');
            const result = yield auth_service_1.AuthService.verifyEmailToDB({
                email: user.email,
                otp,
            });
            // The "pending admin approval" message is only sent for BROTHER/SISTER
            (0, vitest_1.expect)(result.message).not.toContain('admin approval');
        }));
        (0, vitest_1.it)('throws 400 when OTP is expired for JUMMAH', () => __awaiter(void 0, void 0, void 0, function* () {
            const tag = `${Date.now()}-expired`;
            const otp = '000000';
            yield user_model_1.User.create({
                name: `Expired OTP Jummah ${tag}`,
                role: user_1.USER_ROLES.JUMMAH,
                email: `expired-jummah-${tag}@example.com`,
                password: 'Password@123',
                dateOfBirth: new Date('1995-06-15'),
                profileImage: '/default-avatar.svg',
                status: user_1.USER_STATUS.PENDING,
                isVerified: false,
                authentication: {
                    oneTimeCode: otp,
                    // Expired 10 minutes ago
                    expireAt: new Date(Date.now() - 10 * 60 * 1000),
                    isResetPassword: false,
                },
            });
            yield (0, vitest_1.expect)(auth_service_1.AuthService.verifyEmailToDB({ email: `expired-jummah-${tag}@example.com`, otp })).rejects.toMatchObject({
                statusCode: 400,
                message: 'Invalid or expired verification code',
            });
        }));
        (0, vitest_1.it)('throws 400 when OTP is wrong for JUMMAH', () => __awaiter(void 0, void 0, void 0, function* () {
            const { user } = yield createJummahWithOtp('wrong-otp');
            yield (0, vitest_1.expect)(auth_service_1.AuthService.verifyEmailToDB({
                email: user.email,
                otp: '999999', // wrong OTP
            })).rejects.toMatchObject({
                statusCode: 400,
                message: 'Invalid or expired verification code',
            });
        }));
    });
    // ── 3. BROTHER Email Verification → PENDING (awaits admin approval) ─────────
    (0, vitest_1.describe)('verifyEmailToDB — BROTHER (stays PENDING, no tokens)', () => {
        (0, vitest_1.it)('keeps status PENDING and returns NO tokens after OTP verification', () => __awaiter(void 0, void 0, void 0, function* () {
            const { user, otp } = yield createBrotherWithOtp('pending-check');
            const result = yield auth_service_1.AuthService.verifyEmailToDB({
                email: user.email,
                otp,
            });
            console.log('--- BROTHER verifyEmail Response ---\n', JSON.stringify(result, null, 2));
            // BROTHER must NOT receive auth tokens — they need admin approval first
            (0, vitest_1.expect)(result.tokens).toBeNull();
            // Message must mention admin approval
            (0, vitest_1.expect)(result.message).toContain('admin approval');
            // DB: isVerified = true but status must remain PENDING
            const updatedUser = yield user_model_1.User.findById(user._id);
            (0, vitest_1.expect)(updatedUser === null || updatedUser === void 0 ? void 0 : updatedUser.isVerified).toBe(true);
            (0, vitest_1.expect)(updatedUser === null || updatedUser === void 0 ? void 0 : updatedUser.status).toBe(user_1.USER_STATUS.PENDING);
        }));
        (0, vitest_1.it)('returns the user email and verification status in the response data', () => __awaiter(void 0, void 0, void 0, function* () {
            const { user, otp } = yield createBrotherWithOtp('data-shape');
            const result = yield auth_service_1.AuthService.verifyEmailToDB({
                email: user.email,
                otp,
            });
            (0, vitest_1.expect)(result.data).toBeDefined();
            (0, vitest_1.expect)(result.data.email).toBe(user.email);
            (0, vitest_1.expect)(result.data.isVerified).toBe(true);
            (0, vitest_1.expect)(result.data.status).toBe(user_1.USER_STATUS.PENDING);
        }));
    });
    // ── 4. SISTER Email Verification → PENDING (awaits admin approval) ──────────
    (0, vitest_1.describe)('verifyEmailToDB — SISTER (stays PENDING, no tokens)', () => {
        (0, vitest_1.it)('keeps status PENDING and returns NO tokens after OTP verification', () => __awaiter(void 0, void 0, void 0, function* () {
            const { user, otp } = yield createSisterWithOtp('sister-pending');
            const result = yield auth_service_1.AuthService.verifyEmailToDB({
                email: user.email,
                otp,
            });
            console.log('--- SISTER verifyEmail Response ---\n', JSON.stringify(result, null, 2));
            // SISTER must NOT receive auth tokens
            (0, vitest_1.expect)(result.tokens).toBeNull();
            // Message must mention admin approval
            (0, vitest_1.expect)(result.message).toContain('admin approval');
            // DB: isVerified = true, status stays PENDING
            const updatedUser = yield user_model_1.User.findById(user._id);
            (0, vitest_1.expect)(updatedUser === null || updatedUser === void 0 ? void 0 : updatedUser.isVerified).toBe(true);
            (0, vitest_1.expect)(updatedUser === null || updatedUser === void 0 ? void 0 : updatedUser.status).toBe(user_1.USER_STATUS.PENDING);
        }));
    });
    // ── 5. Zod Schema Validation (via UserValidation schemas) ──────────────────
    (0, vitest_1.describe)('Zod createUserZodSchema Validation', () => {
        (0, vitest_1.it)('JUMMAH: validates successfully with only name, email, password, dateOfBirth', () => {
            const result = user_validation_1.UserValidation.createUserZodSchema.safeParse({
                body: {
                    name: 'Test Jummah',
                    email: 'test-jummah@example.com',
                    password: 'Password@123',
                    role: user_1.USER_ROLES.JUMMAH,
                    dateOfBirth: new Date('2000-01-15').toISOString(),
                },
            });
            console.log('--- Zod JUMMAH validation result ---\n', JSON.stringify(result, null, 2));
            (0, vitest_1.expect)(result.success).toBe(true);
        });
        (0, vitest_1.it)('JUMMAH: validates without revertDate (revertDate not required for JUMMAH)', () => {
            const result = user_validation_1.UserValidation.createUserZodSchema.safeParse({
                body: {
                    name: 'No RevertDate Jummah',
                    email: 'norevert-jummah@example.com',
                    password: 'Password@123',
                    role: user_1.USER_ROLES.JUMMAH,
                    dateOfBirth: new Date('1999-07-22').toISOString(),
                    // revertDate NOT provided — should still pass
                },
            });
            (0, vitest_1.expect)(result.success).toBe(true);
        });
        (0, vitest_1.it)('JUMMAH: fails validation when dateOfBirth is missing', () => {
            const result = user_validation_1.UserValidation.createUserZodSchema.safeParse({
                body: {
                    name: 'No DOB Jummah',
                    email: 'nodob-jummah@example.com',
                    password: 'Password@123',
                    role: user_1.USER_ROLES.JUMMAH,
                    // dateOfBirth intentionally omitted
                },
            });
            (0, vitest_1.expect)(result.success).toBe(false);
            const issues = result.error.issues;
            const dobIssue = issues.find((i) => i.path.includes('dateOfBirth'));
            (0, vitest_1.expect)(dobIssue).toBeDefined();
        });
        (0, vitest_1.it)('BROTHER: fails Zod validation when revertDate is missing', () => {
            const result = user_validation_1.UserValidation.createUserZodSchema.safeParse({
                body: {
                    name: 'Brother No Revert',
                    email: 'no-revert@example.com',
                    password: 'Password@123',
                    role: user_1.USER_ROLES.BROTHER,
                    dateOfBirth: new Date('1993-08-25').toISOString(),
                    verificationImage: 'https://example.com/img.jpg',
                    verificationVideo: 'https://example.com/vid.mp4',
                    // revertDate intentionally omitted
                },
            });
            (0, vitest_1.expect)(result.success).toBe(false);
            const issues = result.error.issues;
            const revertIssue = issues.find((i) => i.path.includes('revertDate'));
            (0, vitest_1.expect)(revertIssue).toBeDefined();
            (0, vitest_1.expect)(revertIssue.message).toContain('Revert date is required');
        });
        (0, vitest_1.it)('SISTER: fails Zod validation when revertDate is missing', () => {
            const result = user_validation_1.UserValidation.createUserZodSchema.safeParse({
                body: {
                    name: 'Sister No Revert',
                    email: 'sis-no-revert@example.com',
                    password: 'Password@123',
                    role: user_1.USER_ROLES.SISTER,
                    dateOfBirth: new Date('1997-03-15').toISOString(),
                    verificationImage: 'https://example.com/sis-img.jpg',
                    verificationVideo: 'https://example.com/sis-vid.mp4',
                    // revertDate intentionally omitted
                },
            });
            (0, vitest_1.expect)(result.success).toBe(false);
            const issues = result.error.issues;
            const revertIssue = issues.find((i) => i.path.includes('revertDate'));
            (0, vitest_1.expect)(revertIssue).toBeDefined();
            (0, vitest_1.expect)(revertIssue.message).toContain('Revert date is required');
        });
        (0, vitest_1.it)('BROTHER: validates successfully with all required fields', () => {
            const result = user_validation_1.UserValidation.createUserZodSchema.safeParse({
                body: {
                    name: 'Full Brother',
                    email: 'full-brother@example.com',
                    password: 'Password@123',
                    role: user_1.USER_ROLES.BROTHER,
                    dateOfBirth: new Date('1993-08-25').toISOString(),
                    revertDate: new Date('2017-01-01').toISOString(),
                    verificationImage: 'https://example.com/img.jpg',
                    verificationVideo: 'https://example.com/vid.mp4',
                },
            });
            (0, vitest_1.expect)(result.success).toBe(true);
        });
        (0, vitest_1.it)('BROTHER: validates successfully with only verificationImage', () => {
            const result = user_validation_1.UserValidation.createUserZodSchema.safeParse({
                body: {
                    name: 'Only Img Brother',
                    email: 'only-img-brother@example.com',
                    password: 'Password@123',
                    role: user_1.USER_ROLES.BROTHER,
                    dateOfBirth: new Date('1993-08-25').toISOString(),
                    revertDate: new Date('2017-01-01').toISOString(),
                    verificationImage: 'https://example.com/img.jpg',
                },
            });
            (0, vitest_1.expect)(result.success).toBe(true);
        });
        (0, vitest_1.it)('BROTHER: validates successfully with only verificationVideo', () => {
            const result = user_validation_1.UserValidation.createUserZodSchema.safeParse({
                body: {
                    name: 'Only Vid Brother',
                    email: 'only-vid-brother@example.com',
                    password: 'Password@123',
                    role: user_1.USER_ROLES.BROTHER,
                    dateOfBirth: new Date('1993-08-25').toISOString(),
                    revertDate: new Date('2017-01-01').toISOString(),
                    verificationVideo: 'https://example.com/vid.mp4',
                },
            });
            (0, vitest_1.expect)(result.success).toBe(true);
        });
        (0, vitest_1.it)('BROTHER: fails Zod validation when both verificationImage and verificationVideo are missing', () => {
            const result = user_validation_1.UserValidation.createUserZodSchema.safeParse({
                body: {
                    name: 'No Verification Brother',
                    email: 'no-verification-brother@example.com',
                    password: 'Password@123',
                    role: user_1.USER_ROLES.BROTHER,
                    dateOfBirth: new Date('1993-08-25').toISOString(),
                    revertDate: new Date('2017-01-01').toISOString(),
                },
            });
            (0, vitest_1.expect)(result.success).toBe(false);
            const issues = result.error.issues;
            const verificationIssue = issues.find((i) => i.path.includes('verificationImage'));
            (0, vitest_1.expect)(verificationIssue).toBeDefined();
            (0, vitest_1.expect)(verificationIssue.message).toContain('Either verificationImage or verificationVideo is required');
        });
    });
    // ── 6. Status Transition Sanity ───────────────────────────────────────────
    (0, vitest_1.describe)('Status transitions after email verification', () => {
        (0, vitest_1.it)('JUMMAH ends in ACTIVE while BROTHER ends in PENDING after the same OTP flow', () => __awaiter(void 0, void 0, void 0, function* () {
            const { user: jummahUser, otp: jummahOtp } = yield createJummahWithOtp('side-by-side-j');
            const { user: brotherUser, otp: brotherOtp } = yield createBrotherWithOtp('side-by-side-b');
            // Verify both
            yield auth_service_1.AuthService.verifyEmailToDB({ email: jummahUser.email, otp: jummahOtp });
            yield auth_service_1.AuthService.verifyEmailToDB({ email: brotherUser.email, otp: brotherOtp });
            const freshJummah = yield user_model_1.User.findById(jummahUser._id);
            const freshBrother = yield user_model_1.User.findById(brotherUser._id);
            (0, vitest_1.expect)(freshJummah === null || freshJummah === void 0 ? void 0 : freshJummah.status).toBe(user_1.USER_STATUS.ACTIVE);
            (0, vitest_1.expect)(freshBrother === null || freshBrother === void 0 ? void 0 : freshBrother.status).toBe(user_1.USER_STATUS.PENDING);
        }));
        (0, vitest_1.it)('JUMMAH returns tokens while SISTER returns null tokens after OTP flow', () => __awaiter(void 0, void 0, void 0, function* () {
            var _a;
            const { user: jummahUser, otp: jummahOtp } = yield createJummahWithOtp('token-compare-j');
            const { user: sisterUser, otp: sisterOtp } = yield createSisterWithOtp('token-compare-s');
            const jummahResult = yield auth_service_1.AuthService.verifyEmailToDB({
                email: jummahUser.email,
                otp: jummahOtp,
            });
            const sisterResult = yield auth_service_1.AuthService.verifyEmailToDB({
                email: sisterUser.email,
                otp: sisterOtp,
            });
            // JUMMAH → has tokens
            (0, vitest_1.expect)(jummahResult.tokens).toBeDefined();
            (0, vitest_1.expect)((_a = jummahResult.tokens) === null || _a === void 0 ? void 0 : _a.accessToken).toBeDefined();
            // SISTER → no tokens
            (0, vitest_1.expect)(sisterResult.tokens).toBeNull();
        }));
    });
});
