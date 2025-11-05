import {
  GraphQLEnumType,
  GraphQLID,
  GraphQLList,
  GraphQLObjectType,
  GraphQLString,
} from "graphql";
import {
  AllowCommentsEnum,
  postAvailabilityEnum,
} from "../../interfaces/post.interface";
import { oneUserResponse } from "../user/user.gql.types";
import { UserRepository } from "../../DB/repository/user.repository";
import { UserModel } from "../../DB/models/userModel/User.model";

export const GqlPostAvailabilityEnum = new GraphQLEnumType({
  name: "PostAvailability",
  values: {
    public: { value: postAvailabilityEnum.public },
    friends: { value: postAvailabilityEnum.friends },
    onlyMe: { value: postAvailabilityEnum.onlyMe },
  },
});

export const GqlAllowCommentsEnum = new GraphQLEnumType({
  name: "AllowComments",
  values: {
    allow: { value: AllowCommentsEnum.allow },
    unAllow: { value: AllowCommentsEnum.unAllow },
  },
});

export const OnePostResponse = new GraphQLObjectType({
  name: "OnePostResponse",
  fields: {
    createdBy: { type: oneUserResponse },
    createdByPopulated: {
      type: oneUserResponse,
      resolve: async (parent, args) => {
        console.log({ parent });
        const userModel = new UserRepository(UserModel);
        return await userModel.findOne({ filter: { _id: parent.createdBy } });
      },
    },

    content: { type: GraphQLString },
    attachments: { type: new GraphQLList(GraphQLString) },
    tags: { type: new GraphQLList(GraphQLID) },
    like: { type: new GraphQLList(GraphQLID) },
    availability: { type: GqlPostAvailabilityEnum },
    allowComments: { type: GqlAllowCommentsEnum },
    assetFolderId: { type: GraphQLString },

    freezedAt: { type: GraphQLID },
    freezedBy: { type: new GraphQLList(GraphQLID) },
    restoredAt: { type: GraphQLID },
    restoredBy: { type: new GraphQLList(GraphQLID) },

    createdAt: { type: GraphQLID },
    updatedAt: { type: GraphQLID },
  },
});
