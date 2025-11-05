import { Types } from "mongoose";

export interface IMessage {
  createdBy: Types.ObjectId;
  content: string;

  createdAt?: Date;
  updatedAt?: Date;
}

export interface IChat {
  participants: Types.ObjectId[];
  messages?: IMessage[];
  group?: string;
  group_image?: string;
  roomId: string;
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt?: Date;
}
