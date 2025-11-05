import { Server } from "socket.io";
import { IAuthSocket } from "../gateWay";
import { ChatService } from "./chat.service";

export class ChatEvent {
  private chatService: ChatService;
  constructor() {
    this.chatService = new ChatService();
  }

  sayHi = (socket: IAuthSocket, io: Server) => {
    return socket.on("sayHi", (message: string) => {
      try {
        this.chatService.sayHi({ message, socket });
      } catch (error) {
        return socket.emit("custom_error", error);
      }
    });
  };

  sendMessage = (socket: IAuthSocket, io: Server) => {
    return socket.on(
      "sendMessage",
      (data: { sendTo: string; content: string }) => {
        try {
          return this.chatService.sendMessage({ data, socket });
        } catch (error) {
          return socket.emit("custom_error", error);
        }
      }
    );
  };

  joinRoomGroup = (socket: IAuthSocket, io: Server) => {
    return socket.on("join_room", (data: { roomId: string }) => {
      try {
        return this.chatService.joinRoomGroup({ data, socket });
      } catch (error) {
        return socket.emit("custom_error", error);
      }
    });
  };

  sendGroupMessage = (socket: IAuthSocket, io: Server) => {
    return socket.on(
      "sendGroupMessage",
      (data: { groupId: string; content: string }) => {
        try {
          return this.chatService.sendGroupMessage({ data, socket });
        } catch (error) {
          return socket.emit("custom_error", error);
        }
      }
    );
  };

  typingUser = (socket: IAuthSocket, io: Server) => {
    return socket.on(
      "typing",
      (data: { roomId: string; receiverId: string }) => {
        try {
          return this.chatService.typingUser({ data, socket });
        } catch (error) {
          socket.emit("custom_error", error);
        }
      }
    );
  };
  
  userStoppedTyping = (socket: IAuthSocket, io: Server) => {
    return socket.on(
      "stoppedTyping",
      (data: { roomId: string; receiverId: string }) => {
        try {
          return this.chatService.userStoppedTyping({ data, socket });
        } catch (error) {
          socket.emit("custom_error", error);
        }
      }
    );
  };
}
