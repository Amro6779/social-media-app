"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TwoStepVerificationEnum = exports.ProviderEnum = exports.RoleEnum = exports.GenderEnum = void 0;
var GenderEnum;
(function (GenderEnum) {
    GenderEnum["male"] = "male";
    GenderEnum["female"] = "female";
})(GenderEnum || (exports.GenderEnum = GenderEnum = {}));
var RoleEnum;
(function (RoleEnum) {
    RoleEnum["user"] = "user";
    RoleEnum["admin"] = "admin";
    RoleEnum["superAdmin"] = "super-admin";
})(RoleEnum || (exports.RoleEnum = RoleEnum = {}));
var ProviderEnum;
(function (ProviderEnum) {
    ProviderEnum["GOOGLE"] = "google";
    ProviderEnum["SYSTEM"] = "system";
})(ProviderEnum || (exports.ProviderEnum = ProviderEnum = {}));
var TwoStepVerificationEnum;
(function (TwoStepVerificationEnum) {
    TwoStepVerificationEnum["enabled"] = "enabled";
    TwoStepVerificationEnum["disabled"] = "disabled";
})(TwoStepVerificationEnum || (exports.TwoStepVerificationEnum = TwoStepVerificationEnum = {}));
