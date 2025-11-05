"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.compareHash = exports.generateHash = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const generateHash = async ({ plainText = '', saltRounds = process.env.SALT || '12' }) => {
    return await bcryptjs_1.default.hash(plainText, parseInt(saltRounds));
};
exports.generateHash = generateHash;
const compareHash = async ({ plainText = '', hashValue = '' }) => {
    return await bcryptjs_1.default.compare(plainText, hashValue);
};
exports.compareHash = compareHash;
