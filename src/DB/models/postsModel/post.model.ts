import { HydratedDocument, model, models, Schema } from "mongoose";
import {
  AllowCommentsEnum,
  IPost,
  postAvailabilityEnum,
} from "../../../interfaces/post.interface";

const PostSchema = new Schema<IPost>(
  {
    content: {
      type: String,
      required: function () {
        return this.attachments?.length ? false : true;
      },
      minLength: 2,
      maxLength: 50000,
    },
    attachments: [
      {
        secure_url: { type: String },
        public_id: { type: String },
      },
    ],
    tags: [{ type: Schema.Types.ObjectId, ref: "User" }],
    like: [{ type: Schema.Types.ObjectId, ref: "User", default: [] }],
    availability: {
      type: String,
      enum: postAvailabilityEnum,
      default: postAvailabilityEnum.public,
    },
    allowComments: {
      type: String,
      enum: AllowCommentsEnum,
      default: AllowCommentsEnum.allow,
    },
    assetFolderId: String,

    freezedAt: Date,
    freezedBy: { type: Schema.Types.ObjectId, ref: "User" },
    restoredAt: Date,
    restoredBy: { type: Schema.Types.ObjectId, ref: "User" },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true, strictQuery: true }
);

PostSchema.pre(["find", "findOne", "countDocuments"], function (next) {
  const query = this.getQuery();
  if (query.paranoId === false) {
    this.setQuery({ ...query });
  } else {
    this.setQuery([{ ...query, freezedAt: { $exists: false } }]);
  }
  next();
});

PostSchema.pre(["updateOne", "findOneAndUpdate"], function (next) {
  const query = this.getQuery();
  if (query.paranoId === false) {
    this.setQuery({ ...query });
  } else {
    this.setQuery([{ ...query, freezedAt: { $exists: false } }]);
  }
  next();
});


export const PostModel = models.post || model<IPost>("Post", PostSchema);
export type HPostDocument = HydratedDocument<IPost>;
