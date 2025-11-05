import { Server } from "socket.io";
import { Server as HttpServer } from "node:http";
import {
  decodedToken,
  TokenTypeEnum,
} from "../../utils/security/token.security";
import { IAuthSocket } from "../../interfaces/gateway.interface";
import { AppError } from "../../utils/response/error.response";
import { ChatGateway } from "../chat";

export let io: Server | undefined = undefined;

export const connectedSockets = new Map<string, string>();

export const initIo = async (httpServer: HttpServer) => {
  const chatGateway: ChatGateway = new ChatGateway();
  //initialize socket server
  io = new Server(httpServer, {
    cors: {
      origin: true,
    },
  });

  // middleware
  io.use(async (socket: IAuthSocket, next) => {
    try {
      const { decoded, user } = await decodedToken({
        authorization: socket.handshake?.auth?.authorization as string,
        tokenType: TokenTypeEnum.access,
      });
      socket.credentials = { decoded, user };
      connectedSockets.set(user._id.toString(), socket.id);
      next();
    } catch (error: any) {
      next(error);
    }
  });

  // disconnection
  function disconnection(socket: IAuthSocket) {
    return socket.on("disconnect", () => {
      const removedUserId = socket.credentials?.user?._id?.toString() as string;
      connectedSockets.delete(removedUserId);
      io?.emit("offlineUser", { removedUserId });
    });
  }

  // start connection on domain '/'
  io.on("connection", (socket: IAuthSocket) => {
    try {
      chatGateway.register(socket, getIo());
      const onlineUserId = socket.credentials?.user?._id?.toString() as string;
      connectedSockets.set(onlineUserId, socket.id);
      io?.emit("onlineUser", { onlineUserId });
      disconnection(socket);
    } catch (error) {
      console.log("something went wrong" , error);
    }
  });
};

export const getIo = () => {
  if (!io) {
    throw new AppError("io not initialized", 400);
  }
  return io;
};
