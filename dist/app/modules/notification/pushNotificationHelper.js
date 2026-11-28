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
exports.pushNotificationHelper = void 0;
const logger_1 = require("../../../shared/logger");
const config_1 = __importDefault(require("../../../config"));
const firebase_admin_1 = __importDefault(require("firebase-admin"));
let firebaseInitialized = false;
const ensureFirebaseInitialized = () => {
    var _a;
    if (firebaseInitialized || firebase_admin_1.default.apps.length > 0) {
        firebaseInitialized = true;
        return true;
    }
    const base64Key = (_a = config_1.default.firebase_api_key_base64) === null || _a === void 0 ? void 0 : _a.trim();
    if (!base64Key) {
        logger_1.logger.warn('Firebase service account key is not configured; skipping push notification.');
        return false;
    }
    try {
        const serviceAccountJson = Buffer.from(base64Key, 'base64').toString('utf8');
        const serviceAccount = JSON.parse(serviceAccountJson);
        firebase_admin_1.default.initializeApp({
            credential: firebase_admin_1.default.credential.cert(serviceAccount),
        });
        firebaseInitialized = true;
        return true;
    }
    catch (error) {
        logger_1.logger.warn(`Failed to initialize Firebase Admin SDK; skipping push notification: ${error.message}`);
        return false;
    }
};
// Multiple users
const sendPushNotifications = (values) => __awaiter(void 0, void 0, void 0, function* () {
    if (!ensureFirebaseInitialized())
        return;
    const res = yield firebase_admin_1.default.messaging().sendEachForMulticast(values);
    logger_1.logger.info('Notifications sent successfully', res);
});
// Single user
const sendPushNotification = (values) => __awaiter(void 0, void 0, void 0, function* () {
    if (!ensureFirebaseInitialized())
        return;
    const res = yield firebase_admin_1.default.messaging().send(values);
    logger_1.logger.info('Notification sent successfully', res);
});
exports.pushNotificationHelper = {
    sendPushNotifications,
    sendPushNotification,
};
