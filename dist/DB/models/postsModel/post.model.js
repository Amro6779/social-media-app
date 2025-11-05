"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PostModel = void 0;
const mongoose_1 = require("mongoose");
const post_interface_1 = require("../../../interfaces/post.interface");
const PostSchema = new mongoose_1.Schema({
    content: {
        type: String,
        required: function () {
            return this.attachments?.length ? false : true;
        },
        minLength: 2,
        maxLength: 50000,
    },
    attachments: [
        {
            secure_url: { type: String },
            public_id: { type: String },
        },
    ],
    tags: [{ type: mongoose_1.Schema.Types.ObjectId, ref: "User" }],
    like: [{ type: mongoose_1.Schema.Types.ObjectId, ref: "User", default: [] }],
    availability: {
        type: String,
        enum: post_interface_1.postAvailabilityEnum,
        default: post_interface_1.postAvailabilityEnum.public,
    },
    allowComments: {
        type: String,
        enum: post_interface_1.AllowCommentsEnum,
        default: post_interface_1.AllowCommentsEnum.allow,
    },
    assetFolderId: String,
    freezedAt: Date,
    freezedBy: { type: mongoose_1.Schema.Types.ObjectId, ref: "User" },
    restoredAt: Date,
    restoredBy: { type: mongoose_1.Schema.Types.ObjectId, ref: "User" },
    createdBy: { type: mongoose_1.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true, strictQuery: true });
PostSchema.pre(["find", "findOne", "countDocuments"], function (next) {
    const query = this.getQuery();
    if (query.paranoId === false) {
        this.setQuery({ ...query });
    }
    else {
        this.setQuery([{ ...query, freezedAt: { $exists: false } }]);
    }
    next();
});
PostSchema.pre(["updateOne", "findOneAndUpdate"], function (next) {
    const query = this.getQuery();
    if (query.paranoId === false) {
        this.setQuery({ ...query });
    }
    else {
        this.setQuery([{ ...query, freezedAt: { $exists: false } }]);
    }
    next();
});
exports.PostModel = mongoose_1.models.post || (0, mongoose_1.model)("Post", PostSchema);
