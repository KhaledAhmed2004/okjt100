"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NamazRoutes = void 0;
const express_1 = __importDefault(require("express"));
const user_1 = require("../../../enums/user");
const auth_1 = __importDefault(require("../../middlewares/auth"));
const validateRequest_1 = __importDefault(require("../../middlewares/validateRequest"));
const namaz_controller_1 = require("./namaz.controller");
const namaz_validation_1 = require("./namaz.validation");
const router = express_1.default.Router();
router.get('/surah-list', namaz_controller_1.NamazController.getSurahList);
router.put('/salah-config/:salahType', (0, auth_1.default)(user_1.USER_ROLES.SUPER_ADMIN), (0, validateRequest_1.default)(namaz_validation_1.NamazValidation.salahTypeParamSchema.merge(namaz_validation_1.NamazValidation.upsertSalahConfigBodySchema)), namaz_controller_1.NamazController.upsertSalahConfig);
router.get('/salah-config', (0, auth_1.default)(user_1.USER_ROLES.SUPER_ADMIN), namaz_controller_1.NamazController.getAllSalahConfigs);
router.get('/guide/:salahType', (0, validateRequest_1.default)(namaz_validation_1.NamazValidation.salahTypeParamSchema), namaz_controller_1.NamazController.getPrayerGuide);
router.get('/:salahType', (0, validateRequest_1.default)(namaz_validation_1.NamazValidation.salahTypeParamSchema), namaz_controller_1.NamazController.getPrayerGuide);
exports.NamazRoutes = router;
