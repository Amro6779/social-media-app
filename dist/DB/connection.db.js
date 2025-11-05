"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importDefault(require("mongoose"));
const User_model_1 = require("./models/userModel/User.model");
const token_model_1 = require("./models/tokenModel/token.model");
const post_model_1 = require("./models/postsModel/post.model");
const connect = async () => {
    try {
        const result = await mongoose_1.default.connect(process.env.DB_URI);
        await User_model_1.UserModel.syncIndexes();
        await token_model_1.TokenModel.syncIndexes();
        await post_model_1.PostModel.syncIndexes();
        console.log(result.models);
        console.log("Data Base connected ✅");
    }
    catch (error) {
        return console.log("failed to connect to DB", error);
    }
};
exports.default = connect;
