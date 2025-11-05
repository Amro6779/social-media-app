"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatService = void 0;
const mongoose_1 = require("mongoose");
const chat_model_1 = require("../../DB/models/chatModel/chat.model");
const User_model_1 = require("../../DB/models/userModel/User.model");
const chat_repository_1 = require("../../DB/repository/chat.repository");
const user_repository_1 = require("../../DB/repository/user.repository");
const gateWay_1 = require("../gateWay");
const error_response_1 = require("../../utils/response/error.response");
const success_response_1 = require("../../utils/response/success.response");
const cloud_multer_1 = require("../../cloudinary/cloud.multer");
const uuid_1 = require("uuid");
class ChatService {
    userModel = new user_repository_1.UserRepository(User_model_1.UserModel);
    chatModel = new chat_repository_1.ChatRepository(chat_model_1.ChatModel);
    constructor() { }
    sayHi = ({ message, socket }) => {
        console.log(message);
    };
    sendMessage = async ({ data, socket, }) => {
        const { content, sendTo } = data;
        const createdBy = socket.credentials?.user?._id;
        console.log({ content, sendTo, createdBy });
        const user = await this.userModel.findOne({
            filter: {
                _id: mongoose_1.Types.ObjectId.createFromHexString(sendTo),
                friends: { $in: createdBy },
            },
        });
        if (!user) {
            throw new error_response_1.AppError("no matching friends", 404);
        }
        let chat = undefined;
        chat = await this.chatModel.findOneAndUpdate({
            filter: {
                group: { $exists: false },
                participants: {
                    $all: [mongoose_1.Types.ObjectId.createFromHexString(sendTo), createdBy],
                },
            },
            update: {
                $addToSet: { messages: { content, createdBy } },
            },
        });
        if (!chat) {
            const [newChat] = (await this.chatModel.create({
                data: [
                    {
                        participants: [
                            mongoose_1.Types.ObjectId.createFromHexString(sendTo),
                            createdBy,
                        ],
                        createdBy,
                        messages: [{ content, createdBy }],
                    },
                ],
            })) || [];
            if (!newChat) {
                socket.emit("Custom_error", "fail to send this message");
            }
        }
        socket.emit("successMessage", { content });
        socket
            .to(gateWay_1.connectedSockets.get(sendTo))
            .emit("newMessage", { content, from: socket.credentials?.user });
    };
    sendGroupMessage = async ({ data, socket, }) => {
        const { content, groupId } = data;
        const createdBy = socket.credentials?.user?._id;
        const group = await this.chatModel.findOneAndUpdate({
            filter: {
                _id: mongoose_1.Types.ObjectId.createFromHexString(groupId),
                group: { $exists: true },
                participants: { $in: createdBy },
            },
            update: {
                messages: {
                    $addToSet: { messages: { content, createdBy } },
                },
            },
        });
        if (!group) {
            throw new error_response_1.AppError("fail to find group", 404);
        }
        socket.emit("successMessage", { content });
        socket
            .to(group.roomId)
            .emit("newMessage", { content, from: socket.credentials?.user, groupId });
    };
    getChat = async (req, res) => {
        const authReq = req;
        const { userId } = authReq.params;
        console.log({ userId });
        const chat = await this.chatModel.findOneChat({
            filter: {
                group: { $exists: false },
                participants: {
                    $all: [mongoose_1.Types.ObjectId.createFromHexString(userId), authReq.user?._id],
                },
            },
            page: authReq.query.page,
            size: authReq.query.size,
            options: {
                populate: [
                    {
                        path: "participants",
                    },
                ],
            },
        });
        if (!chat) {
            throw new error_response_1.AppError("could not find any chat", 400);
        }
        return (0, success_response_1.successResponse)({ res, data: { chat } });
    };
    getChattingGroup = async (req, res) => {
        const authReq = req;
        const { groupId } = authReq.params;
        console.log({ groupId });
        const chat = await this.chatModel.findOneChat({
            filter: {
                group: { $exists: true },
                participants: {
                    $in: authReq.user?._id,
                },
                _id: groupId,
            },
            page: authReq.query.page,
            size: authReq.query.size,
            options: {
                populate: [
                    {
                        path: "participants",
                    },
                    {
                        path: "messages.createdBy",
                    },
                    {
                        path: "createdBy",
                    },
                ],
            },
        });
        if (!chat) {
            throw new error_response_1.AppError("could not find any chat", 400);
        }
        return (0, success_response_1.successResponse)({ res, data: { chat } });
    };
    createChattingGroup = async (req, res) => {
        const authReq = req;
        const checkParticipants = await this.userModel.find({
            filter: {
                _id: { $in: authReq.body.participants },
                friends: { $in: authReq.user?._id },
            },
        });
        if (checkParticipants.length !== authReq.body.participants.length) {
            throw new error_response_1.AppError("fail to find some participants", 404);
        }
        let roomId = authReq.body.group.replaceAll(/\s+/g, "_") + "_" + (0, uuid_1.v4)();
        let groupImage = "undefined";
        if (req.file) {
            const uploaded = await (0, cloud_multer_1.uploadFile)({
                file: authReq.file,
                path: `chat/${roomId}`,
            });
            groupImage = uploaded.secure_url;
        }
        const [chat] = (await this.chatModel.create({
            data: [
                {
                    createdBy: authReq.user?._id,
                    group_image: groupImage,
                    group: authReq.body.group,
                    roomId,
                    participants: authReq.body.participants,
                },
            ],
        })) || [];
        if (!chat) {
            throw new error_response_1.AppError("fail to create this group", 400);
        }
        return process.env.MOOD === "development "
            ? (0, success_response_1.successResponse)({ res, data: { chat }, statusCode: 201 })
            : (0, success_response_1.successResponse)({ res });
    };
    joinRoomGroup = async ({ data, socket, }) => {
        const checkRoom = await this.chatModel.findOne({
            filter: {
                participants: { $in: socket.credentials?.user?._id },
                roomId: data.roomId,
            },
        });
        if (!checkRoom) {
            throw new error_response_1.AppError("failed to find room", 404);
        }
        socket.join(data.roomId);
    };
    typingUser = async ({ data, socket, }) => {
        const { roomId, receiverId } = data;
        const typingUserId = socket.credentials?.user._id?.toString();
        if (roomId) {
            socket.to(roomId).emit("typingUser", { userId: typingUserId });
        }
        else if (receiverId) {
            if (gateWay_1.connectedSockets.get(receiverId)) {
                gateWay_1.io?.to(gateWay_1.connectedSockets.get(receiverId)).emit("typingUser", {
                    userId: typingUserId,
                });
            }
        }
    };
    userStoppedTyping = async ({ data, socket, }) => {
        const { roomId, receiverId } = data;
        const typingUserId = socket.credentials?.user._id?.toString();
        if (roomId) {
            socket.to(roomId).emit("userStoppedTyping", { userId: typingUserId });
        }
        else if (receiverId) {
            if (gateWay_1.connectedSockets.get(receiverId)) {
                gateWay_1.io?.to(gateWay_1.connectedSockets.get(receiverId)).emit("userStoppedTyping", { userId: typingUserId });
            }
        }
    };
}
exports.ChatService = ChatService;
