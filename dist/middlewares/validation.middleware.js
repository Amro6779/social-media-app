"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generalFields = exports.validation = void 0;
const mongoose_1 = require("mongoose");
const zod_1 = require("zod");
const validation = (schema) => {
    return (req, res, next) => {
        const errors = [];
        for (const key of Object.keys(schema)) {
            if (!schema[key])
                continue;
            if (req.file) {
                req.body.attachment = req.file;
            }
            if (req.files) {
                req.body.attachments = req.files;
            }
            const validationResult = schema[key].safeParse(req[key]);
            if (!validationResult.success) {
                const error = validationResult.error;
                errors.push({
                    key,
                    issues: error.issues.map((issue) => {
                        return { path: issue.path[0], message: issue.message };
                    }),
                });
            }
        }
        if (errors.length) {
            return res.status(400).json({ message: "validation error", errors });
        }
        return next();
    };
};
exports.validation = validation;
exports.generalFields = {
    id: zod_1.z.string().refine((val) => {
        return mongoose_1.Types.ObjectId.isValid(val);
    }, { error: "invalid objectId format" }),
    userName: zod_1.z
        .string({ error: "username is required und must hold string value" })
        .min(2, { error: "min is 2 characters" })
        .max(20),
    email: zod_1.z.email(),
    phone: zod_1.z.string().regex(/^(002|\+2)?01[0125][0-9]{8}$/),
    gender: zod_1.z.string(),
    password: zod_1.z
        .string()
        .regex(/^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[a-zA-Z]).{8,}$/),
    confirmPassword: zod_1.z.string(),
    otp: zod_1.z.string().regex(/^\d{6}$/),
    file: function (mimetype) {
        return zod_1.z.strictObject({
            fieldname: zod_1.z.string(),
            originalname: zod_1.z.string(),
            encoding: zod_1.z.string(),
            mimetype: zod_1.z.enum(mimetype),
            buffer: zod_1.z.any(),
            path: zod_1.z.string(),
            size: zod_1.z.number().positive(),
        }).refine((data) => {
            return data.path || data.buffer;
        }, {
            message: "Either path or buffer must be provided",
        });
    },
};
