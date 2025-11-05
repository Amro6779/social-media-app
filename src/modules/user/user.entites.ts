import { HUserDocument } from "../../DB/models/userModel/User.model";



export interface IUsersResponse {
    message: string;
    statusCode: number;
    data: { users: HUserDocument[] };
  }