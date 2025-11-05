import { Types } from "mongoose";

export enum postAvailabilityEnum {
  public = "public",
  friends = "friends",
  onlyMe = "onlyMe",
}

export enum AllowCommentsEnum {
  allow = "allow",
  unAllow = "unAllow"
}

export enum LikeActionEnum {
  like = "like",
  unlike = "unlike",
}

export interface IPost {
  content?: string;
  attachments?: [string];
  tags?: Types.ObjectId[];
  like: Types.ObjectId[];
  availability: postAvailabilityEnum;
  allowComments: AllowCommentsEnum;
  assetFolderId: string; 

  freezedAt?: Date;
  freezedBy?: Types.ObjectId[];
  restoredAt?: Date;
  restoredBy?: Types.ObjectId[];
  createdBy: Types.ObjectId;

  createdAt: Date;
  updatedAt: Date;
}