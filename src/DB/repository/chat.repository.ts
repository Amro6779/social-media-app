import {
  HydratedDocument,
  Model,
  ProjectionType,
  QueryOptions,
  RootFilterQuery,
} from "mongoose";
import { IChat as TDocument } from "../../interfaces/chat.interface.js";
import { DatabaseRepository } from "./database.repository.js";

export class ChatRepository extends DatabaseRepository<TDocument> {
  constructor(protected override readonly model: Model<TDocument>) {
    super(model);
  }

  async findOneChat({
    filter,
    select,
    options,
    page = 1,
    size = 5,
  }: {
    filter: RootFilterQuery<TDocument>;
    select?: ProjectionType<TDocument>;
    options?: QueryOptions<TDocument>;
    page?: number;
    size?: number;
  }): Promise<HydratedDocument<TDocument> | null> {
    page = Math.floor(!page || page < 1 ? 1 : page);
    size = Math.floor(!size || size < 1 ? 5 : size);
    const doc = this.model.findOne(filter, {
      messages: { $slice: [-page*size, size] },
    });

    if (options) {
      doc.setOptions(options);
    }

    return await doc.exec();
  }
}
