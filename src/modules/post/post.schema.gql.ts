import {
  GraphQLEnumType,
  GraphQLID,
  GraphQLNonNull,
} from "graphql";
import { PostResolver } from "./post.resolver";
import { OnePostResponse } from "./post.gql.types";
import { LikeActionEnum } from "../../interfaces/post.interface";

class PostGQLSchema {
  private postResolver: PostResolver = new PostResolver();
  constructor() {}

  registerQuery = () => {
    return {
      getPost: {
        type: OnePostResponse,
        args: { postId: { type: new GraphQLNonNull(GraphQLID) } },
        resolve: this.postResolver.getPost,
      },
    };
  };

  registerMutation = () => {
    return {
      likePost: {
        type: OnePostResponse,
        args: {
          postId: { type: new GraphQLNonNull(GraphQLID) },
          action: {
            type: new GraphQLNonNull(
              new GraphQLEnumType({
                name: "likeAction",
                values: {
                  like: { value: LikeActionEnum.like },
                  unlike: { value: LikeActionEnum.unlike },
                },
              })
            ),
          },
        },
        resolve: this.postResolver.likePost,
      },
    };
  };
}

export default new PostGQLSchema();
