import {
  DeleteResult,
  MongooseUpdateQueryOptions,
  ProjectionType,
  QueryOptions,
  UpdateQuery,
  UpdateWriteOpResult,
} from "mongoose";
import {
  CreateOptions,
  HydratedDocument,
  Model,
  RootFilterQuery,
} from "mongoose";

export abstract class DatabaseRepository<TDocument> {
  constructor(protected readonly model: Model<TDocument>) {}

  async create({
    data,
    options,
  }: {
    data: Partial<TDocument>[];
    options?: CreateOptions | undefined;
  }): Promise<HydratedDocument<TDocument>[] | undefined> {
    return await this.model.create(data, options);
  }

  async findOne({
  filter,
  select,
  options,
}: {
  filter: RootFilterQuery<TDocument>;
  select?: ProjectionType<TDocument>;
  options?: QueryOptions<TDocument>;
}): Promise<HydratedDocument<TDocument> | null> {
  

  const doc = this.model.findOne(filter || {}).select(select || ""); 

  if (options) {
    doc.setOptions(options);
  }
  

  return await doc.exec();
}

  async paginate({
    filter,
    select,
    options = {},
    page = "all",
    size,
  }: {
    filter?: RootFilterQuery<TDocument>;
    select?: ProjectionType<TDocument> | undefined;
    options?: QueryOptions<TDocument> | undefined;
    page?: number | "all";
    size?: number;
  }): Promise<any> {
    let doc_count: number | undefined = undefined;
    let pages: number = 1;
    if (page != "all") {
      page = Math.floor(page < 1 ? 1 : page);
      options.limit = Math.floor(size || Number(process.env.PAGE_SIZE) || 2);
      options.skip = (page - 1) * options.limit;
      doc_count = await this.model.countDocuments(filter);
      pages = Math.ceil(doc_count / options.limit);
    }
    const result = await this.find({
      filter: filter || {},
      select,
      options,
    });

    return {
      doc_count,
      pages,
      currentPage: page,
      limit: options.limit,
      result,
    };
  }

  async find({
    filter,
    select,
    options,
  }: {
    filter: RootFilterQuery<TDocument>;
    select?: ProjectionType<TDocument> | undefined;
    options?: QueryOptions<TDocument> | undefined;
  }): Promise<HydratedDocument<TDocument>[]> {
    const doc = this.model.find(filter || {}).select(select || "");

    if (options?.skip !== undefined) {
      doc.skip(options.skip);
    }

    if (options?.limit !== undefined) {
      doc.limit(options.limit);
    }

    return await doc.exec();
  }

  async updateOne({
    filter,
    update,
    options,
  }: {
    filter: RootFilterQuery<TDocument>;
    update: UpdateQuery<TDocument>;
    options?: MongooseUpdateQueryOptions<TDocument> | null;
  }): Promise<UpdateWriteOpResult> {
    return await this.model.updateOne(
      filter || {},
      { ...update, $inc: { __v: 1 } },
      options
    );
  }

  async findOneAndUpdate({
    filter = {},
    update = {},
    options,
  }: {
    filter: RootFilterQuery<TDocument>;
    update: UpdateQuery<TDocument>;
    options?: QueryOptions | null;
  }): Promise<HydratedDocument<TDocument> | null> {
    if (Array.isArray(update)) {
      update.push({ $set: { __v: { $add: ["__v", 1] } } });
      return this.model.findByIdAndUpdate(filter, update, options);
    }
    return await this.model.findOneAndUpdate(
      filter,
      { ...update, $inc: { __v: 1 } },
      options
    );
  }

  async deleteOne({
    filter,
  }: {
    filter: RootFilterQuery<TDocument>;
  }): Promise<DeleteResult> {
    return await this.model.deleteOne(filter);
  }

  async deleteMany({
    filter,
  }: {
    filter: RootFilterQuery<TDocument>;
  }): Promise<DeleteResult> {
    return await this.model.deleteMany(filter);
  }
}
