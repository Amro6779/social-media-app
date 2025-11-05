"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getIo = exports.initIo = exports.connectedSockets = exports.io = void 0;
const socket_io_1 = require("socket.io");
const token_security_1 = require("../../utils/security/token.security");
const error_response_1 = require("../../utils/response/error.response");
const chat_1 = require("../chat");
exports.io = undefined;
exports.connectedSockets = new Map();
const initIo = async (httpServer) => {
    const chatGateway = new chat_1.ChatGateway();
    exports.io = new socket_io_1.Server(httpServer, {
        cors: {
            origin: true,
        },
    });
    exports.io.use(async (socket, next) => {
        try {
            const { decoded, user } = await (0, token_security_1.decodedToken)({
                authorization: socket.handshake?.auth?.authorization,
                tokenType: token_security_1.TokenTypeEnum.access,
            });
            socket.credentials = { decoded, user };
            exports.connectedSockets.set(user._id.toString(), socket.id);
            next();
        }
        catch (error) {
            next(error);
        }
    });
    function disconnection(socket) {
        return socket.on("disconnect", () => {
            const removedUserId = socket.credentials?.user?._id?.toString();
            exports.connectedSockets.delete(removedUserId);
            exports.io?.emit("offlineUser", { removedUserId });
        });
    }
    exports.io.on("connection", (socket) => {
        try {
            chatGateway.register(socket, (0, exports.getIo)());
            const onlineUserId = socket.credentials?.user?._id?.toString();
            exports.connectedSockets.set(onlineUserId, socket.id);
            exports.io?.emit("onlineUser", { onlineUserId });
            disconnection(socket);
        }
        catch (error) {
            console.log("something went wrong", error);
        }
    });
};
exports.initIo = initIo;
const getIo = () => {
    if (!exports.io) {
        throw new error_response_1.AppError("io not initialized", 400);
    }
    return exports.io;
};
exports.getIo = getIo;
