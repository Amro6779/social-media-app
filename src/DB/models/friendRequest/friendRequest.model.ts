import { HydratedDocument, model, models, Schema } from "mongoose";
import { IFriendRequest } from "../../../interfaces/friendRequest.interface";

const FriendRequestSchema = new Schema<IFriendRequest>(
  {
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    sendTo: { type: Schema.Types.ObjectId, ref: "User" , required: true},
    acceptedAt:Date,

  },
  { timestamps: true, strictQuery: true }
);

FriendRequestSchema.pre(["find", "findOne", "countDocuments"], function (next) {
  const query = this.getQuery();
  if (query.paranoId === false) {
    this.setQuery({ ...query });
  } else {
    this.setQuery([{ ...query, freezedAt: { $exists: false } }]);
  }
  next();
});

FriendRequestSchema.pre(["updateOne", "findOneAndUpdate"], function (next) {
  const query = this.getQuery();
  if (query.paranoId === false) {
    this.setQuery({ ...query });
  } else {
    this.setQuery([{ ...query, freezedAt: { $exists: false } }]);
  }
  next();
});

export const FriendRequestModel =
  models.FriendRequest ||
  model<IFriendRequest>("FriendRequest", FriendRequestSchema);
export type HFriendRequestDocument = HydratedDocument<IFriendRequest>;
