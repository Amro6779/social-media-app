"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.endPoint = void 0;
const user_interface_1 = require("../interfaces/user.interface");
exports.endPoint = {
    profile: [user_interface_1.RoleEnum.user],
    restoreAccount: [user_interface_1.RoleEnum.admin],
    deleteAccount: [user_interface_1.RoleEnum.admin],
    dashBoard: [user_interface_1.RoleEnum.admin, user_interface_1.RoleEnum.superAdmin]
};
