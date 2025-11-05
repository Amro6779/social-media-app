import {
  GraphQLInputObjectType,
  GraphQLInt,
  GraphQLNonNull,
  GraphQLString,
} from "graphql";
import { HUserDocument } from "../../DB/models/userModel/User.model";

export interface IAuthGQLUser {
  user: HUserDocument;
}

export const uniformGqlResponse = ({
  name,
  data,
}: {
  name: string;
  data: any;
}) => {
  return new GraphQLInputObjectType({
    name,
    fields: {
      message: { type: new GraphQLNonNull(GraphQLString) },
      statusCode: { type: new GraphQLNonNull(GraphQLInt) },
      data: { type: data },
    },
  });
};
