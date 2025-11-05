import { v4 as uuid } from "uuid";
import multer, { FileFilterCallback } from "multer";
import { Request } from "express";
import os from "node:os";
import { AppError } from "../utils/response/error.response";
import { cloud } from "./cloudinary";
import { Readable } from "node:stream";
import { AdminAndResourceOptions, UploadApiResponse } from "cloudinary";

export const fileValidators = {
  image: ["image/png", "image/jpeg", "image/gif", "image/jpg"],
  document: ["application/pdf", "application/msword"],
};

export enum storageEnum {
  memory = "memory",
  disk = "disk",
}

// export const cloudFileUpload = ({
//   validation = [],
// }: {
//   validation: Array<string>;
// }) => {
//   const storage: StorageEngine = multer.diskStorage({});

//   function fileFilter(req: Request, file: Express.Multer.File, callback: any) {
//     if (validation.includes(file.mimetype)) {
//       return callback(null, true);
//     }
//     return callback("in-valid file format", false);
//   }

//   return multer({ fileFilter, storage });
// };
export const cloudFileUpload = ({
  validation = [],
  storageApproach = storageEnum.memory,
  maxSizeMB = 2,
}: {
  validation: string[];
  storageApproach?: storageEnum;
  maxSizeMB?: number;
}): multer.Multer => {
  const storage =
    storageApproach === storageEnum.memory
      ? multer.memoryStorage()
      : multer.diskStorage({
          destination: os.tmpdir(),
          filename: function (
            req: Request,
            file: Express.Multer.File,
            callBack
          ) {
            return callBack(null, `${uuid()}_${file.originalname}`);
          },
        });

  function fileFilter(
    req: Request,
    file: Express.Multer.File,
    callBack: FileFilterCallback
  ) {
    if (!validation.includes(file.mimetype)) {
      return callBack(new AppError("in-valid file format", 400));
    }
    return callBack(null, true);
  }
  return multer({
    fileFilter,
    limits: { fileSize: maxSizeMB * 1024 * 1024 },
    storage,
  });
};

export const uploadFile = async ({
  file,
  path = "general",
}: {
  file: Express.Multer.File;
  path: string;
}): Promise<UploadApiResponse> => {
  if (file.path) {
    return await cloud().uploader.upload(file.path, {
      folder: `${process.env.CLOUD_NAME}/${path}`,
    });
  }
  if (file.buffer) {
    return new Promise<UploadApiResponse>((resolve, reject) => {
      const uploadStream = cloud().uploader.upload_stream(
        { folder: `${process.env.CLOUD_NAME}/${path}` },
        (error, result) => {
          if (error) {
            return reject(error);
          }
          resolve(result as UploadApiResponse);
        }
      );
      Readable.from(file.buffer).pipe(uploadStream);
    });
  }
  throw new AppError("File is missing both path and buffer", 404);
};

export const uploadFiles = async ({
  files = [],
  storageApproach = storageEnum.memory,
  path = "general",
}: {
  files: Express.Multer.File[];
  storageApproach?: storageEnum
  path: string;
}): Promise<UploadApiResponse[]> => {
  const attachments: UploadApiResponse[] = [];
  for (const file of files) {
    const result: UploadApiResponse = await uploadFile({ file, path });
    attachments.push(result);
  }

  return attachments;
};

export const destroyFile = async ({
  public_id = "",
}: {
  public_id: string;
}): Promise<void> => {
  return await cloud().uploader.destroy(public_id);
};

export const deleteResources = async ({
  public_id = [],
  options = { type: "upload", resource_type: "image" },
}: {
  public_id: string[];
  options?: AdminAndResourceOptions;
}): Promise<void> => {
  return await cloud().api.delete_resources(public_id, options);
};

export const deleteFolderByPrefix = async ({
  prefix = "",
}: {
  prefix: string;
}): Promise<void> => {
  return await cloud().api.delete_resources_by_prefix(prefix);
};
