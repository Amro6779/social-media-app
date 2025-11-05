// import express, { type Express, type Request} from "express"   <<<<<<< old way for importing in typescript

import { resolve } from "node:path";
import { config } from "dotenv";
config({ path: resolve("./config/.env.development") });
import type { Express, NextFunction, Request, Response } from "express";
import express from "express";
import cors from "cors";

import { authRouter, initIo, postRouter, schema, userRouter } from "./modules";

import { globalErrorHandling } from "./utils/response/error.response";
import connect from "./DB/connection.db";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { chatRouter } from "./modules/chat";
import { authentication } from "./middlewares/authentication.middleware";
import { createHandler } from "graphql-http/lib/use/express";
// import {
//   GraphQLBoolean,
//   GraphQLEnumType,
//   GraphQLError,
//   GraphQLID,
//   GraphQLInt,
//   GraphQLList,
//   GraphQLNonNull,
//   GraphQLObjectType,
//   GraphQLSchema,
//   GraphQLString,
// } from "graphql";
// import { createHandler } from "graphql-http/lib/use/express";
// import { GenderEnum } from "./interfaces/user.interface";
// import { authentication } from "./middlewares/authentication.middleware";

const limiter = rateLimit({
  windowMs: 60 * 60000,
  limit: 2000,
  message: { error: " Too many requests please try again later " },
  statusCode: 429,
  standardHeaders: "draft-8",
  legacyHeaders: true,
});

// const GraphQLGenderEnum = new GraphQLEnumType({
//   name: "genderEnumName",
//   values: {
//     male: { value: "male" },
//     female: { value: "female" },
//   },
// });

// const users = [
//   {
//     id: 1,
//     name: "Amro",
//     email: "mr487680@gmail.com",
//     password: 456,
//     gender: "male",
//   },
//   {
//     id: 2,
//     name: "Kareem",
//     email: "kareem@gmail.com",
//     password: 432,
//     gender: "male",
//   },
//   {
//     id: 3,
//     name: "Ali",
//     email: "ali@gmail.com",
//     password: 234,
//     gender: "male",
//   },
// ];
// const GraphQLOneUserResponse = new GraphQLObjectType({
//   name: "OneUserResponse",
//   fields: {
//     id: { type: GraphQLID },
//     name: { type: GraphQLString },
//     email: { type: GraphQLString },
//     gender: { type: GraphQLGenderEnum },
//   },
// });
const bootstrap = async (): Promise<void> => {
  const port: number | string = process.env.PORT || 5000;
  const app: Express = express();
  app.use(cors(), express.json(), helmet(), limiter);

  // app Routing

  app.use("/auth", authRouter);
  app.use("/user", userRouter);
  app.use("/post", postRouter);
  app.use("/chat", chatRouter);
  app.all("/graphql" , authentication() , createHandler({schema : schema , context : (req)=>({
    user:req.raw
  })}))
  app.use(globalErrorHandling);

  // graphql

  // const schema = new GraphQLSchema({
  //   query: new GraphQLObjectType({
  //     name: "mainSchemaQueryNoSpace", //<<<<<<< no spaces from 0-9 & a-z & A-Z & _
  //     description: "optional text",
  //     fields: {
  //       sayHi: {
  //         type: new GraphQLNonNull(GraphQLString),
  //         description: "field for saying hi",
  //         resolve: (parent, args, context: any) => {
  //           console.log(context);
  //           return "Hello graphQl";
  //         },
  //       },
  //       checkBoolean: {
  //         type: new GraphQLObjectType({
  //           name: "checkBooleanResponseType",
  //           fields: {
  //             message: { type: GraphQLString },
  //             statusCode: { type: GraphQLInt },
  //             data: {
  //               type: new GraphQLObjectType({
  //                 name: "result of the Boolean check",
  //                 fields: {
  //                   result: { type: GraphQLBoolean },
  //                 },
  //               }),
  //             },
  //           },
  //         }),
  //         description: "check for boolean",
  //         resolve: (parent, args) => {
  //           return { message: "Done", statusCode: 200, data: { result: true } };
  //         },
  //       },
  //       getUsers: {
  //         type: new GraphQLList(GraphQLOneUserResponse),
  //         args: {
  //           name: { type: new GraphQLNonNull(GraphQLString) },
  //           gender: {
  //             type: GraphQLGenderEnum,
  //           },
  //         },
  //         resolve: (parent, args: { name: string; gender: GenderEnum }) => {
  //           return users.filter((ele) => {
  //             return ele.gender === args.gender;
  //           });
  //         },
  //       },
  //       getUser: {
  //         type: GraphQLOneUserResponse,
  //         args: {
  //           id: { type: new GraphQLNonNull(GraphQLID) },
  //         },
  //         resolve: (parent, args: { id: number }) => {
  //           const user = users.find((ele) => {
  //             return ele.id === args.id;
  //           });
  //           if (!user) {
  //             // throw new AppError("n matching user" , 404);
  //             throw new GraphQLError(" no matching ", {
  //               extensions: {
  //                 statusCode: 404,
  //               },
  //             });
  //           }
  //           return user;
  //         },
  //       },
  //     },
  //   }),
  // });

  // app.all(
  //   "/graphQl",
  //   authentication(),
  //   createHandler({
  //     schema,
  //     context: (req) => ({
  //       req:req.raw.user,
  //     }),
  //   })
  // );

  app.get("/", (req: Request, res: Response, next: NextFunction) => {
    return res
      .status(200)
      .json({ message: "welcome to our Social App from Backend💖" });
  });

  await connect();

  const httpServer = app.listen(port, () => {
    console.log(`server is running on port ${port} ✅`);
  });

  initIo(httpServer);

  // io.of('/admin').on('connection' , (socket)=>{

  //   console.log("admin");
  // });

  // io.use(async (socket, next) => {
  //   try {
  //     console.log({ authorizationToken: socket.handshake.auth.authorization });
  //     if (!socket.handshake?.auth?.authorization) {
  //       throw new AppError("missing token" , 400);
  //     }
  //     next();
  //   } catch (error: any) {
  //     next(error);
  //   }
  // });

  // console.log(`${socket.id} connected to the server ✔`);
  // connectedSocket.push(socket.id);
  // console.log(connectedSocket);
  // socket.on("disconnect", () => {
  //   console.log(`${socket.id} disconnected from the server ❌`);
  // });

  // socket.on("sayHi", (data, callback) => {
  // console.log({ data });
  // callback("Hello from BE to FE Ack way");

  // socket.emit("sayHello" , "Hello from BE to FE");
  // io.emit("sayHello" , "Hello from BE to FE");
  // socket.broadcast.emit("sayHello" , "Hello from BE to FE");
  // socket
  //   .to(connectedSocket[connectedSocket.length - 2] as string)
  //   .emit("sayHello", "Hello from BE to FE");
  // io
  //   .to(connectedSocket)
  //   .emit("sayHello", "Hello from BE to FE");
  // io
  //   .except(connectedSocket[connectedSocket.length - 2] as string)
  //   .emit("sayHello", "Hello from BE to FE");
  // socket
  //   .except(connectedSocket)
  //   .emit("sayHello", "Hello from BE to FE");
  // });

  // socket.emit("productStock" , {productId:555 , stock : 8} , (response : string)=>{
  //   console.log({response});
  // })
};

export default bootstrap;
