import { HydratedDocument, model, models, Schema } from "mongoose";
import { IChat, IMessage } from "../../../interfaces/chat.interface";

const MessageSchema = new Schema<IMessage>(
  {
    content: { type: String, required: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true, strictQuery: true }
);

const ChatSchema = new Schema<IChat>(
  {
    participants: [
      { type: Schema.Types.ObjectId, ref: "User", required: true },
    ],
    messages: [MessageSchema],
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    group: String,
    group_image: { type: String },
    roomId: {
      type: String,
      required: function () {
        return !!this.group;
      },
    },
  },
  {
    timestamps: true,
    strictQuery: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
  }
);

// ChatSchema.pre(["find", "findOne", "countDocuments"], function (next) {
//   const query = this.getQuery();
//   if (query.paranoId === false) {
//     this.setQuery({ ...query });
//   } else {
//     this.setQuery([{ ...query, freezedAt: { $exists: false } }]);
//   }
//   next();
// });

// ChatSchema.pre(["updateOne", "findOneAndUpdate"], function (next) {
//   const query = this.getQuery();
//   if (query.paranoId === false) {
//     this.setQuery({ ...query });
//   } else {
//     this.setQuery([{ ...query, freezedAt: { $exists: false } }]);
//   }
//   next();
// });

export const ChatModel = models.Chat || model<IChat>("Chat", ChatSchema);
// export const MessageModel = models.Message || model<IMessage>("Message" , MessageSchema);
export type HMessageDocument = HydratedDocument<IMessage>;
export type HChatDocument = HydratedDocument<IChat>;
