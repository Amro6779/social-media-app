import { RoleEnum } from "../interfaces/user.interface";



export const endPoint = {
    profile:[RoleEnum.user],
    restoreAccount:[RoleEnum.admin],
    deleteAccount:[RoleEnum.admin],
    dashBoard:[RoleEnum.admin , RoleEnum.superAdmin]
}