"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatEvent = void 0;
const chat_service_1 = require("./chat.service");
class ChatEvent {
    chatService;
    constructor() {
        this.chatService = new chat_service_1.ChatService();
    }
    sayHi = (socket, io) => {
        return socket.on("sayHi", (message) => {
            try {
                this.chatService.sayHi({ message, socket });
            }
            catch (error) {
                return socket.emit("custom_error", error);
            }
        });
    };
    sendMessage = (socket, io) => {
        return socket.on("sendMessage", (data) => {
            try {
                return this.chatService.sendMessage({ data, socket });
            }
            catch (error) {
                return socket.emit("custom_error", error);
            }
        });
    };
    joinRoomGroup = (socket, io) => {
        return socket.on("join_room", (data) => {
            try {
                return this.chatService.joinRoomGroup({ data, socket });
            }
            catch (error) {
                return socket.emit("custom_error", error);
            }
        });
    };
    sendGroupMessage = (socket, io) => {
        return socket.on("sendGroupMessage", (data) => {
            try {
                return this.chatService.sendGroupMessage({ data, socket });
            }
            catch (error) {
                return socket.emit("custom_error", error);
            }
        });
    };
    typingUser = (socket, io) => {
        return socket.on("typing", (data) => {
            try {
                return this.chatService.typingUser({ data, socket });
            }
            catch (error) {
                socket.emit("custom_error", error);
            }
        });
    };
    userStoppedTyping = (socket, io) => {
        return socket.on("stoppedTyping", (data) => {
            try {
                return this.chatService.userStoppedTyping({ data, socket });
            }
            catch (error) {
                socket.emit("custom_error", error);
            }
        });
    };
}
exports.ChatEvent = ChatEvent;
