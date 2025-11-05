import { HydratedDocument, model, models, Schema } from "mongoose";
import { IComment } from "../../../interfaces/comment.interface";

const CommentSchema = new Schema<IComment>(
  {
    content: {
      type: String,
      required: function () {
        return this.attachments?.length ? false : true;
      },
      minLength: 2,
      maxLength: 50000,
    },
    attachments: [String],
    tags: [{ type: Schema.Types.ObjectId, ref: "User" }],
    like: [{ type: Schema.Types.ObjectId, ref: "User", default: [] }],

    freezedAt: Date,
    freezedBy: { type: Schema.Types.ObjectId, ref: "User" },
    restoredAt: Date,
    restoredBy: { type: Schema.Types.ObjectId, ref: "User" },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    postId: { type: Schema.Types.ObjectId, ref: "post", required: true },
    commentId: { type: Schema.Types.ObjectId, ref: "comment" },
  },
  { timestamps: true, strictQuery: true }
);

CommentSchema.pre(["find", "findOne", "countDocuments"], function (next) {
  const query = this.getQuery();
  if (query.paranoId === false) {
    this.setQuery({ ...query });
  } else {
    this.setQuery([{ ...query, freezedAt: { $exists: false } }]);
  }
  next();
});

CommentSchema.pre(["updateOne", "findOneAndUpdate"], function (next) {
  const query = this.getQuery();
  if (query.paranoId === false) {
    this.setQuery({ ...query });
  } else {
    this.setQuery([{ ...query, freezedAt: { $exists: false } }]);
  }
  next();
});

export const CommentModel = models.Comment || model<IComment>("Comment", CommentSchema);
export type HCommentDocument = HydratedDocument<IComment>;
