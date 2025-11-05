import type { Request, Response, NextFunction } from "express";
import { GraphQLError } from "graphql";
import { Types } from "mongoose";
import { ZodError, ZodObject, ZodType } from "zod";
import { z } from "zod";

type RequestType = keyof Request;
type SchemaType = Partial<Record<RequestType, ZodType>>;

type validationErrorsType = Array<{
  key: RequestType;
  issues: Array<{
    path: (string | number | symbol | undefined)[];
    message: string;
  }>;
}>;

export const validation = (schema: SchemaType) => {
  return (
    req: Request,
    res: Response,
    next: NextFunction
  ): Response | NextFunction => {
    // const errors : {key : RequestType , issues:{path:string | number | symbol | undefined , message:string}[]}[] = [];

    const validationErrors: validationErrorsType = [];

    for (const key of Object.keys(schema) as RequestType[]) {
      if (!schema[key]) continue;
      if (req.file) {
        req.body.attachment = req.file;
      }
      if (req.files) {
        req.body.attachments = req.files;
      }
      const validationResult = schema[key].safeParse(req[key]);
      if (!validationResult.success) {
        const error = validationResult.error as ZodError;
        validationErrors.push({
          key,
          issues: error.issues.map((issue) => {
            return { path: issue.path, message: issue.message };
          }),
        });
      }
    }

    if (validationErrors.length) {
      return res
        .status(400)
        .json({ message: "validation error", validationErrors });
    }

    return next() as unknown as NextFunction;
  };
};
export const GqlValidation = async (schema: ZodObject, args: any) => {
  const validationResult = await schema.safeParseAsync(args);
  if (!validationResult.success) {
    const error = validationResult.error as ZodError;
    throw new GraphQLError("Validation Error", {
      extensions: {
        statusCode: 400,
        issues: error.issues.map((issue) => {
          return { path: issue.path, message: issue.message };
        }),
      },
    });
  }
};

export const generalFields = {
  id: z.string().refine(
    (val) => {
      return Types.ObjectId.isValid(val);
    },
    { error: "invalid objectId format" }
  ),
  userName: z
    .string({ error: "username is required und must hold string value" })
    .min(2, { error: "min is 2 characters" })
    .max(20),
  email: z.email(),
  phone: z.string().regex(/^(002|\+2)?01[0125][0-9]{8}$/),
  gender: z.string(),
  password: z
    .string()
    .regex(/^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[a-zA-Z]).{8,}$/),
  confirmPassword: z.string(),
  otp: z.string().regex(/^\d{6}$/),
  file: function (mimetype: string[]) {
    return z
      .strictObject({
        fieldname: z.string(),
        originalname: z.string(),
        encoding: z.string(),
        mimetype: z.enum(mimetype),
        buffer: z.any(),
        path: z.string(),
        size: z.number().positive(),
      })
      .refine(
        (data) => {
          return data.path || data.buffer;
        },
        {
          message: "Either path or buffer must be provided",
        }
      );
  },
};
