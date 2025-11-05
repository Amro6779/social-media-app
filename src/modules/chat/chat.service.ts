import { Types } from "mongoose";
import { ChatModel } from "../../DB/models/chatModel/chat.model";
import { UserModel } from "../../DB/models/userModel/User.model";
import { ChatRepository } from "../../DB/repository/chat.repository";
import { UserRepository } from "../../DB/repository/user.repository";
import { connectedSockets, IAuthSocket, io } from "../gateWay";
import { AppError } from "../../utils/response/error.response";
import { Request, Response } from "express";
import { successResponse } from "../../utils/response/success.response";
import { IAuthUser } from "../../middlewares/authentication.middleware";
import { uploadFile } from "../../cloudinary/cloud.multer";
import { v4 as uuid } from "uuid";

export class ChatService {
  private userModel = new UserRepository(UserModel);
  private chatModel = new ChatRepository(ChatModel);
  constructor() {}

  sayHi = ({ message, socket }: { message: string; socket: IAuthSocket }) => {
    console.log(message);
  };

  sendMessage = async ({
    data,
    socket,
  }: {
    data: { sendTo: string; content: string };
    socket: IAuthSocket;
  }) => {
    const { content, sendTo } = data;
    const createdBy = socket.credentials?.user?._id as Types.ObjectId;
    console.log({ content, sendTo, createdBy });

    const user = await this.userModel.findOne({
      filter: {
        _id: Types.ObjectId.createFromHexString(sendTo),
        friends: { $in: createdBy },
      },
    });

    if (!user) {
      throw new AppError("no matching friends", 404);
    }

    let chat = undefined;
    chat = await this.chatModel.findOneAndUpdate({
      filter: {
        group: { $exists: false },
        participants: {
          $all: [Types.ObjectId.createFromHexString(sendTo), createdBy],
        },
      },
      update: {
        $addToSet: { messages: { content, createdBy } },
      },
    });

    if (!chat) {
      const [newChat] =
        (await this.chatModel.create({
          data: [
            {
              participants: [
                Types.ObjectId.createFromHexString(sendTo),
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
      .to(connectedSockets.get(sendTo) as string)
      .emit("newMessage", { content, from: socket.credentials?.user });
  };

  sendGroupMessage = async ({
    data,
    socket,
  }: {
    data: { groupId: string; content: string };
    socket: IAuthSocket;
  }) => {
    const { content, groupId } = data;
    const createdBy = socket.credentials?.user?._id as Types.ObjectId;

    const group = await this.chatModel.findOneAndUpdate({
      filter: {
        _id: Types.ObjectId.createFromHexString(groupId),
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
      throw new AppError("fail to find group", 404);
    }

    socket.emit("successMessage", { content });
    socket
      .to(group.roomId as string)
      .emit("newMessage", { content, from: socket.credentials?.user, groupId });
  };

  getChat = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;
    const { userId } = authReq.params as unknown as { userId: string };

    console.log({ userId });
    const chat = await this.chatModel.findOneChat({
      filter: {
        group: { $exists: false },
        participants: {
          $all: [Types.ObjectId.createFromHexString(userId), authReq.user?._id],
        },
      },
      page: authReq.query.page as unknown as number,
      size: authReq.query.size as unknown as number,
      options: {
        populate: [
          {
            path: "participants",
          },
        ],
      },
    });

    if (!chat) {
      throw new AppError("could not find any chat", 400);
    }

    return successResponse({ res, data: { chat } });
  };

  getChattingGroup = async (req: Request, res: Response): Promise<Response> => {
    const authReq = req as IAuthUser;
    const { groupId } = authReq.params as unknown as { groupId: string };

    console.log({ groupId });
    const chat = await this.chatModel.findOneChat({
      filter: {
        group: { $exists: true },
        participants: {
          $in: authReq.user?._id,
        },
        _id: groupId,
      },
      page: authReq.query.page as unknown as number,
      size: authReq.query.size as unknown as number,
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
      throw new AppError("could not find any chat", 400);
    }

    return successResponse({ res, data: { chat } });
  };

  createChattingGroup = async (
    req: Request,
    res: Response
  ): Promise<Response> => {
    const authReq = req as IAuthUser;
    const checkParticipants = await this.userModel.find({
      filter: {
        _id: { $in: authReq.body.participants },
        friends: { $in: authReq.user?._id },
      },
    });

    if (checkParticipants.length !== authReq.body.participants.length) {
      throw new AppError("fail to find some participants", 404);
    }

    let roomId = authReq.body.group.replaceAll(/\s+/g, "_") + "_" + uuid();
    let groupImage: string | undefined = "undefined";
    if (req.file) {
      const uploaded = await uploadFile({
        file: authReq.file as Express.Multer.File,
        path: `chat/${roomId}`,
      });

      groupImage = uploaded.secure_url;
    }
    const [chat] =
      (await this.chatModel.create({
        data: [
          {
            createdBy: authReq.user?._id as Types.ObjectId,
            group_image: groupImage as string,
            group: authReq.body.group,
            roomId,
            participants: authReq.body.participants,
          },
        ],
      })) || [];
    if (!chat) {
      throw new AppError("fail to create this group", 400);
    }

    return process.env.MOOD === "development "
      ? successResponse({ res, data: { chat }, statusCode: 201 })
      : successResponse({ res });
  };

  joinRoomGroup = async ({
    data,
    socket,
  }: {
    data: { roomId: string };
    socket: IAuthSocket;
  }) => {
    const checkRoom = await this.chatModel.findOne({
      filter: {
        participants: { $in: socket.credentials?.user?._id },
        roomId: data.roomId,
      },
    });

    if (!checkRoom) {
      throw new AppError("failed to find room", 404);
    }

    socket.join(data.roomId);
  };

  typingUser = async ({
    data,
    socket,
  }: {
    data: { roomId: string; receiverId: string };
    socket: IAuthSocket;
  }) => {
    const { roomId, receiverId } = data;
    const typingUserId = socket.credentials?.user._id?.toString();

    if (roomId) {
      socket.to(roomId).emit("typingUser", { userId: typingUserId });
    } else if (receiverId) {
      if (connectedSockets.get(receiverId)) {
        io?.to(connectedSockets.get(receiverId) as string).emit("typingUser", {
          userId: typingUserId,
        });
      }
    }
  };

  userStoppedTyping = async ({
    data,
    socket,
  }: {
    data: { roomId: string; receiverId: string };
    socket: IAuthSocket;
  }) => {
    const { roomId, receiverId } = data;
    const typingUserId = socket.credentials?.user._id?.toString();

    if (roomId) {
      socket.to(roomId).emit("userStoppedTyping", { userId: typingUserId });
    } else if (receiverId) {
      if (connectedSockets.get(receiverId)) {
        io?.to(connectedSockets.get(receiverId) as string).emit(
          "userStoppedTyping",
          { userId: typingUserId }
        );
      }
    }
  };
}
