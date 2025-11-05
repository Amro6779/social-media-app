"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authentication = void 0;
const token_security_1 = require("../utils/security/token.security");
const error_response_1 = require("../utils/response/error.response");
const authentication = (accessRole = [], tokenType = token_security_1.TokenTypeEnum.access) => {
    return async (req, res, next) => {
        const authReq = req;
        const { user } = await (0, token_security_1.decodedToken)({
            authorization: req.headers.authorization,
            tokenType: tokenType,
        });
        if (!accessRole.includes(user.role)) {
            throw new error_response_1.AppError("forbidden access", 403);
        }
        authReq.user = user;
        return next();
    };
};
exports.authentication = authentication;
