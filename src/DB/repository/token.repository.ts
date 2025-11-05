import { Model } from "mongoose";
import  IToken  from "../../interfaces/token.interface";
import { DatabaseRepository } from "./database.repository";




export class TokenRepository extends DatabaseRepository<IToken> {
    constructor(protected override readonly model : Model<IToken>){
        super(model)
    }
}