import { Types } from "mongoose";


interface IToken {
    jti:string;
    expiresIn:number;
    userId:Types.ObjectId;
}

export default IToken;