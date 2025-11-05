import { IAuthGQLUser } from "../graphql";
import { IUsersResponse } from "./user.entites";
import { UserService } from "./user.service";

export class UserResolver {
  private userService: UserService = new UserService();
  constructor() {}

  sayHi = (parent: unknown, args: {}, context: IAuthGQLUser): string => {
    return this.userService.sayHi(args, context.user);
  };

  checkBoolean = (
    parent: unknown,
    args: {},
    context: IAuthGQLUser
  ): boolean => {
    return this.userService.checkBoolean(args, context.user);
  };

  getUsers = async (
    parent: unknown,
    args: {},
    context: IAuthGQLUser
  ): Promise<IUsersResponse> => {
    return {
      message: "Done",
      statusCode: 200,
      data: {
        users: await this.userService.getUsers(context.user),
      },
    };
  };
}
