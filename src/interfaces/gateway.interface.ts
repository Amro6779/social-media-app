import { JwtPayload } from "jsonwebtoken";
import { Socket } from "socket.io";
import { HUserDocument } from "../DB/models/userModel/User.model";

export interface ICredentials {
    user: Partial<HUserDocument>;
    decoded: JwtPayload;
}

export interface IAuthSocket extends Socket {
    credentials?:ICredentials
}
