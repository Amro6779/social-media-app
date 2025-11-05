"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatRepository = void 0;
const database_repository_js_1 = require("./database.repository.js");
class ChatRepository extends database_repository_js_1.DatabaseRepository {
    model;
    constructor(model) {
        super(model);
        this.model = model;
    }
    async findOneChat({ filter, select, options, page = 1, size = 5, }) {
        page = Math.floor(!page || page < 1 ? 1 : page);
        size = Math.floor(!size || size < 1 ? 5 : size);
        const doc = this.model.findOne(filter, {
            messages: { $slice: [-page * size, size] },
        });
        if (options) {
            doc.setOptions(options);
        }
        return await doc.exec();
    }
}
exports.ChatRepository = ChatRepository;
