import { Types } from "mongoose";
import { IPost } from "./post.interface";

export interface IComment {
  postId: Types.ObjectId | Partial<IPost>;
  commentId: Types.ObjectId;
  createdBy: Types.ObjectId;

  content?: string;
  attachments?: [string];
  tags?: Types.ObjectId[];
  like: Types.ObjectId[];


  freezedAt?: Date;
  freezedBy?: Types.ObjectId[];
  restoredAt?: Date;
  restoredBy?: Types.ObjectId[];

  createdAt: Date;
  updatedAt?: Date;
}
