import { Model } from "mongoose";
import {IComment as TDocument} from "../../interfaces/comment.interface.js";
import { DatabaseRepository } from "./database.repository.js";



export class CommentRepository extends DatabaseRepository<TDocument> {

  constructor(protected override readonly model:Model<TDocument>){
    super(model);
  }

}