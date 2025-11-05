"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FriendRequestModel = void 0;
const mongoose_1 = require("mongoose");
const FriendRequestSchema = new mongoose_1.Schema({
    createdBy: { type: mongoose_1.Schema.Types.ObjectId, ref: "User", required: true },
    sendTo: { type: mongoose_1.Schema.Types.ObjectId, ref: "User", required: true },
    acceptedAt: Date,
}, { timestamps: true, strictQuery: true });
FriendRequestSchema.pre(["find", "findOne", "countDocuments"], function (next) {
    const query = this.getQuery();
    if (query.paranoId === false) {
        this.setQuery({ ...query });
    }
    else {
        this.setQuery([{ ...query, freezedAt: { $exists: false } }]);
    }
    next();
});
FriendRequestSchema.pre(["updateOne", "findOneAndUpdate"], function (next) {
    const query = this.getQuery();
    if (query.paranoId === false) {
        this.setQuery({ ...query });
    }
    else {
        this.setQuery([{ ...query, freezedAt: { $exists: false } }]);
    }
    next();
});
exports.FriendRequestModel = mongoose_1.models.FriendRequest ||
    (0, mongoose_1.model)("FriendRequest", FriendRequestSchema);
