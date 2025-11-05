import { GraphQLObjectType, GraphQLSchema } from "graphql";
import { userGQLSchema } from "../user";
import { postGQLSchema } from "../post";

const query = new GraphQLObjectType({
  name: "mainSchemaQuery",
  description: "holdMainSchemaQueryFields",
  fields: {
    ...userGQLSchema.registerQuery(),
    ...postGQLSchema.registerQuery(),
  },
});

const mutation = new GraphQLObjectType({
  name: "mainSchemaMutation",
  description: "holdMainSchemaMutationFields",
  fields: {
    ...postGQLSchema.registerMutation(),
  },
});

export const schema = new GraphQLSchema({
  query: query,
  mutation: mutation,
});
