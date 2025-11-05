import { HydratedDocument, model, models, Schema } from "mongoose";
import IToken from "../../../interfaces/token.interface";




const tokenSchema = new Schema<IToken>({

    jti:{type:String , required:true , unique:true},
    expiresIn:{type:Number , required:true},
    userId: {type: Schema.Types.ObjectId , required:true , ref: "User"},

} , {timestamps:true})

export const TokenModel = models.Token || model<IToken>("Token" , tokenSchema);
export type HTokenDocument = HydratedDocument<IToken>;