"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createRevokeToken = exports.decodedToken = exports.generateLoginCredentials = exports.getSignature = exports.detectSignatureLevel = exports.verifyToken = exports.generateToken = exports.LogoutEnum = exports.TokenTypeEnum = exports.SignatureTokenEnum = void 0;
const uuid_1 = require("uuid");
const jsonwebtoken_1 = require("jsonwebtoken");
const user_interface_1 = require("../../interfaces/user.interface");
const error_response_1 = require("../response/error.response");
const user_repository_1 = require("../../DB/repository/user.repository");
const User_model_1 = require("../../DB/models/userModel/User.model");
const token_repository_1 = require("../../DB/repository/token.repository");
const token_model_1 = require("../../DB/models/tokenModel/token.model");
var SignatureTokenEnum;
(function (SignatureTokenEnum) {
    SignatureTokenEnum["Bearer"] = "Bearer";
    SignatureTokenEnum["System"] = "System";
})(SignatureTokenEnum || (exports.SignatureTokenEnum = SignatureTokenEnum = {}));
var TokenTypeEnum;
(function (TokenTypeEnum) {
    TokenTypeEnum["access"] = "access";
    TokenTypeEnum["refresh"] = "refresh";
})(TokenTypeEnum || (exports.TokenTypeEnum = TokenTypeEnum = {}));
var LogoutEnum;
(function (LogoutEnum) {
    LogoutEnum["only"] = "only";
    LogoutEnum["all"] = "all";
})(LogoutEnum || (exports.LogoutEnum = LogoutEnum = {}));
const generateToken = async (payload, secret = process.env.ACCESS_USER_TOKEN_SIGNATURE, options = {
    expiresIn: Number(process.env.ACCESS_TOKEN_EXPIRES_IN),
}) => {
    return (0, jsonwebtoken_1.sign)(payload, secret, options);
};
exports.generateToken = generateToken;
const verifyToken = async (token, secret) => {
    return (0, jsonwebtoken_1.verify)(token, secret);
};
exports.verifyToken = verifyToken;
const detectSignatureLevel = async (role) => {
    let signatureLevel = SignatureTokenEnum.Bearer;
    switch (role) {
        case user_interface_1.RoleEnum.admin:
        case user_interface_1.RoleEnum.superAdmin:
            signatureLevel = SignatureTokenEnum.System;
            break;
        default:
            signatureLevel = SignatureTokenEnum.Bearer;
            break;
    }
    return signatureLevel;
};
exports.detectSignatureLevel = detectSignatureLevel;
const getSignature = async (signatureLevel) => {
    let signatures = {
        access_signature: "",
        refresh_signature: "",
    };
    switch (signatureLevel) {
        case SignatureTokenEnum.System:
            signatures.access_signature = process.env
                .ACCESS_TOKEN_SYSTEM_SIGNATURE;
            signatures.refresh_signature = process.env
                .REFRESH_TOKEN_SYSTEM_SIGNATURE;
            break;
        default:
            signatures.access_signature = process.env
                .ACCESS_TOKEN_USER_SIGNATURE;
            signatures.refresh_signature = process.env
                .REFRESH_TOKEN_USER_SIGNATURE;
            break;
    }
    return signatures;
};
exports.getSignature = getSignature;
const generateLoginCredentials = async (user) => {
    const { access_signature, refresh_signature } = await (0, exports.getSignature)(user.role !== user_interface_1.RoleEnum.user
        ? SignatureTokenEnum.System
        : SignatureTokenEnum.Bearer);
    const jwtid = (0, uuid_1.v4)();
    const access_token = await (0, exports.generateToken)({ _id: user._id }, access_signature, { expiresIn: Number(process.env.ACCESS_TOKEN_EXPIRES_IN), jwtid });
    const refresh_token = await (0, exports.generateToken)({ _id: user._id }, refresh_signature, { expiresIn: Number(process.env.REFRESH_TOKEN_EXPIRES_IN), jwtid });
    return { access_token, refresh_token };
};
exports.generateLoginCredentials = generateLoginCredentials;
const decodedToken = async ({ authorization, tokenType = TokenTypeEnum.access, }) => {
    const userModel = new user_repository_1.UserRepository(User_model_1.UserModel);
    const tokenModel = new token_repository_1.TokenRepository(token_model_1.TokenModel);
    const [bearer, token] = authorization.split(" ") || [];
    if (!bearer || !token) {
        throw new error_response_1.AppError("missing token parts", 401);
    }
    const { access_signature, refresh_signature } = await (0, exports.getSignature)(bearer === SignatureTokenEnum.Bearer
        ? SignatureTokenEnum.Bearer
        : SignatureTokenEnum.System);
    const decoded = await (0, exports.verifyToken)(token, tokenType === TokenTypeEnum.access ? access_signature : refresh_signature);
    if (!decoded?._id || !decoded?.iat) {
        throw new error_response_1.AppError("invalid token payload", 400);
    }
    if (await tokenModel.findOne({ filter: { jti: decoded.jti } })) {
        throw new error_response_1.AppError("old login credential", 400);
    }
    const user = await userModel.findOne({
        filter: { _id: decoded._id },
    });
    if (!user) {
        throw new error_response_1.AppError("not registered account", 400);
    }
    if (user.changeCredentialsTime?.getTime() || 0 > decoded.iat * 1000) {
        throw new error_response_1.AppError("not registered account", 400);
    }
    return { user, decoded };
};
exports.decodedToken = decodedToken;
const createRevokeToken = async (decoded) => {
    const tokenModel = new token_repository_1.TokenRepository(token_model_1.TokenModel);
    const [result] = (await tokenModel.create({
        data: [
            {
                jti: decoded.jti,
                expiresIn: decoded.iat +
                    Number(process.env.REFRESH_TOKEN_EXPIRES_IN),
                userId: decoded._id,
            },
        ],
    })) || [];
    if (!result) {
        throw new error_response_1.AppError("revoke this token", 403);
    }
    return result;
};
exports.createRevokeToken = createRevokeToken;
