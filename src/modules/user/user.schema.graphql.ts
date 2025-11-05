import { GraphQLBoolean, GraphQLString } from "graphql";
import { UserResolver } from "./user.resolver";
import { getUsersGqlResponse } from "./user.gql.types";

class UserGQLSchema {
  private userResolver: UserResolver = new UserResolver();
  constructor() {}

  registerQuery = () => {
    return {
      sayHi: {
        type: GraphQLString,
        resolve: this.userResolver.sayHi,
      },

      checkBoolean: {
        type: GraphQLBoolean,
        resolve: this.userResolver.checkBoolean,
      },

      getUsers: {
        type: getUsersGqlResponse,
        resolve: this.userResolver.getUsers,
      },
    };
  };
}

export default new UserGQLSchema();
