import { Server } from "socket.io";
import { IAuthSocket } from "../../interfaces/gateway.interface";
import { ChatEvent } from "./chat.events";

export class ChatGateway {
  private chatEvents: ChatEvent;
  constructor() {
    this.chatEvents = new ChatEvent();
  }

  register = (socket: IAuthSocket, io: Server) => {
    try {
      this.chatEvents.sayHi(socket, io);
      this.chatEvents.sendMessage(socket, io);
      this.chatEvents.joinRoomGroup(socket, io);
      this.chatEvents.sendGroupMessage(socket, io);
      this.chatEvents.typingUser(socket, io);
      this.chatEvents.userStoppedTyping(socket , io);
    } catch (error) {
      socket.emit("custom_error", error);
    }
  };
}
