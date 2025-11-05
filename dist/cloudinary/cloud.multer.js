"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteFolderByPrefix = exports.deleteResources = exports.destroyFile = exports.uploadFiles = exports.uploadFile = exports.cloudFileUpload = exports.storageEnum = exports.fileValidators = void 0;
const uuid_1 = require("uuid");
const multer_1 = __importDefault(require("multer"));
const node_os_1 = __importDefault(require("node:os"));
const error_response_1 = require("../utils/response/error.response");
const cloudinary_1 = require("./cloudinary");
const node_stream_1 = require("node:stream");
exports.fileValidators = {
    image: ["image/png", "image/jpeg", "image/gif", "image/jpg"],
    document: ["application/pdf", "application/msword"],
};
var storageEnum;
(function (storageEnum) {
    storageEnum["memory"] = "memory";
    storageEnum["disk"] = "disk";
})(storageEnum || (exports.storageEnum = storageEnum = {}));
const cloudFileUpload = ({ validation = [], storageApproach = storageEnum.memory, maxSizeMB = 2, }) => {
    const storage = storageApproach === storageEnum.memory
        ? multer_1.default.memoryStorage()
        : multer_1.default.diskStorage({
            destination: node_os_1.default.tmpdir(),
            filename: function (req, file, callBack) {
                return callBack(null, `${(0, uuid_1.v4)()}_${file.originalname}`);
            },
        });
    function fileFilter(req, file, callBack) {
        if (!validation.includes(file.mimetype)) {
            return callBack(new error_response_1.AppError("in-valid file format", 400));
        }
        return callBack(null, true);
    }
    return (0, multer_1.default)({
        fileFilter,
        limits: { fileSize: maxSizeMB * 1024 * 1024 },
        storage,
    });
};
exports.cloudFileUpload = cloudFileUpload;
const uploadFile = async ({ file, path = "general", }) => {
    if (file.path) {
        return await (0, cloudinary_1.cloud)().uploader.upload(file.path, {
            folder: `${process.env.CLOUD_NAME}/${path}`,
        });
    }
    if (file.buffer) {
        return new Promise((resolve, reject) => {
            const uploadStream = (0, cloudinary_1.cloud)().uploader.upload_stream({ folder: `${process.env.CLOUD_NAME}/${path}` }, (error, result) => {
                if (error) {
                    return reject(error);
                }
                resolve(result);
            });
            node_stream_1.Readable.from(file.buffer).pipe(uploadStream);
        });
    }
    throw new error_response_1.AppError("File is missing both path and buffer", 404);
};
exports.uploadFile = uploadFile;
const uploadFiles = async ({ files = [], storageApproach = storageEnum.memory, path = "general", }) => {
    const attachments = [];
    for (const file of files) {
        const result = await (0, exports.uploadFile)({ file, path });
        attachments.push(result);
    }
    return attachments;
};
exports.uploadFiles = uploadFiles;
const destroyFile = async ({ public_id = "", }) => {
    return await (0, cloudinary_1.cloud)().uploader.destroy(public_id);
};
exports.destroyFile = destroyFile;
const deleteResources = async ({ public_id = [], options = { type: "upload", resource_type: "image" }, }) => {
    return await (0, cloudinary_1.cloud)().api.delete_resources(public_id, options);
};
exports.deleteResources = deleteResources;
const deleteFolderByPrefix = async ({ prefix = "", }) => {
    return await (0, cloudinary_1.cloud)().api.delete_resources_by_prefix(prefix);
};
exports.deleteFolderByPrefix = deleteFolderByPrefix;
