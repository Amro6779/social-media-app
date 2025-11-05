import { Model } from "mongoose";
import {IPost as TDocument} from "../../interfaces/post.interface.js";
import { DatabaseRepository } from "./database.repository.js";



export class PostRepository extends DatabaseRepository<TDocument> {

  constructor(protected override readonly model:Model<TDocument>){
    super(model);
  }

}