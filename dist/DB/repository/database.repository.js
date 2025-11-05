"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseRepository = void 0;
class DatabaseRepository {
    model;
    constructor(model) {
        this.model = model;
    }
    async create({ data, options, }) {
        return await this.model.create(data, options);
    }
    async findOne({ filter, select, options, }) {
        const doc = this.model.findOne(filter || {}).select(select || "");
        if (options) {
            doc.setOptions(options);
        }
        return await doc.exec();
    }
    async paginate({ filter, select, options = {}, page = "all", size, }) {
        let doc_count = undefined;
        let pages = 1;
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
    async find({ filter, select, options, }) {
        const doc = this.model.find(filter || {}).select(select || "");
        if (options?.skip !== undefined) {
            doc.skip(options.skip);
        }
        if (options?.limit !== undefined) {
            doc.limit(options.limit);
        }
        return await doc.exec();
    }
    async updateOne({ filter, update, options, }) {
        return await this.model.updateOne(filter || {}, { ...update, $inc: { __v: 1 } }, options);
    }
    async findOneAndUpdate({ filter = {}, update = {}, options, }) {
        if (Array.isArray(update)) {
            update.push({ $set: { __v: { $add: ["__v", 1] } } });
            return this.model.findByIdAndUpdate(filter, update, options);
        }
        return await this.model.findOneAndUpdate(filter, { ...update, $inc: { __v: 1 } }, options);
    }
    async deleteOne({ filter, }) {
        return await this.model.deleteOne(filter);
    }
    async deleteMany({ filter, }) {
        return await this.model.deleteMany(filter);
    }
}
exports.DatabaseRepository = DatabaseRepository;
