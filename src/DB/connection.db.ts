import mongoose from "mongoose";
import { UserModel } from "./models/userModel/User.model";
import { TokenModel } from "./models/tokenModel/token.model";
import { PostModel } from "./models/postsModel/post.model";

const connect = async ():Promise<void> =>{
    try {
        const result = await mongoose.connect(process.env.DB_URI as string);
        await UserModel.syncIndexes();
        await TokenModel.syncIndexes();
        await PostModel.syncIndexes();
        console.log(result.models);
        console.log("Data Base connected ✅" );
    } catch (error : unknown) {
        return console.log("failed to connect to DB" , error);
    }
}

export default connect;