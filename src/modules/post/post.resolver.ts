import { LikeActionEnum } from "../../interfaces/post.interface";
import { GqlAuthorization } from "../../middlewares/authentication.middleware";
import { GqlValidation } from "../../middlewares/validation.middleware";
import { IAuthGQLUser } from "../graphql";
import { endPoint } from "./post.endPoint";
import { PostService } from "./post.service";
import { likeGqlPost } from "./post.validation";

export class PostResolver {
  private postService: PostService = new PostService();
  constructor() {}

  getPost = (
    parent: unknown,
    args: { postId: string },
    context: IAuthGQLUser
  ) => {
    console.log({ args, context });
    return this.postService.getGraphQLPost(args, context.user);
  };

  likePost = async (
    parent: unknown,
    args: { postId: string; action: LikeActionEnum },
    context: IAuthGQLUser
  ) => {
    console.log({ args, context });
    await GqlValidation(likeGqlPost, args);
    await GqlAuthorization(endPoint.likePost , context.user.role)
    return this.postService.likeGraphPost(args, context.user);
  };
}
