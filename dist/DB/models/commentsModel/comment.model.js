"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommentModel = void 0;
const mongoose_1 = require("mongoose");
const CommentSchema = new mongoose_1.Schema({
    content: {
        type: String,
        required: function () {
            return this.attachments?.length ? false : true;
        },
        minLength: 2,
        maxLength: 50000,
    },
    attachments: [String],
    tags: [{ type: mongoose_1.Schema.Types.ObjectId, ref: "User" }],
    like: [{ type: mongoose_1.Schema.Types.ObjectId, ref: "User", default: [] }],
    freezedAt: Date,
    freezedBy: { type: mongoose_1.Schema.Types.ObjectId, ref: "User" },
    restoredAt: Date,
    restoredBy: { type: mongoose_1.Schema.Types.ObjectId, ref: "User" },
    createdBy: { type: mongoose_1.Schema.Types.ObjectId, ref: "User", required: true },
    postId: { type: mongoose_1.Schema.Types.ObjectId, ref: "post", required: true },
    commentId: { type: mongoose_1.Schema.Types.ObjectId, ref: "comment" },
}, { timestamps: true, strictQuery: true });
CommentSchema.pre(["find", "findOne", "countDocuments"], function (next) {
    const query = this.getQuery();
    if (query.paranoId === false) {
        this.setQuery({ ...query });
    }
    else {
        this.setQuery([{ ...query, freezedAt: { $exists: false } }]);
    }
    next();
});
CommentSchema.pre(["updateOne", "findOneAndUpdate"], function (next) {
    const query = this.getQuery();
    if (query.paranoId === false) {
        this.setQuery({ ...query });
    }
    else {
        this.setQuery([{ ...query, freezedAt: { $exists: false } }]);
    }
    next();
});
exports.CommentModel = mongoose_1.models.Comment || (0, mongoose_1.model)("Comment", CommentSchema);
