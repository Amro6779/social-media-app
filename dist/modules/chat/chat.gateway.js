"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatGateway = void 0;
const chat_events_1 = require("./chat.events");
class ChatGateway {
    chatEvents;
    constructor() {
        this.chatEvents = new chat_events_1.ChatEvent();
    }
    register = (socket, io) => {
        try {
            this.chatEvents.sayHi(socket, io);
            this.chatEvents.sendMessage(socket, io);
            this.chatEvents.joinRoomGroup(socket, io);
            this.chatEvents.sendGroupMessage(socket, io);
            this.chatEvents.typingUser(socket, io);
            this.chatEvents.userStoppedTyping(socket, io);
        }
        catch (error) {
            socket.emit("custom_error", error);
        }
    };
}
exports.ChatGateway = ChatGateway;
