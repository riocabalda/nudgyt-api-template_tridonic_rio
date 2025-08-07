import fs from 'fs';
import fsPromises from 'fs/promises';
import multer, { FileFilterCallback } from 'multer';
import path from 'path';
import { MAX_FILE_SIZE } from '../constants/uploader';

type FileTypeConfig = {
  fieldName: string;
  allowedTypes: string[];
  maxCount?: number;
  destination: string;
};

type UploaderOptions = {
  fileTypes: FileTypeConfig[];
  maxFileSize?: number;
};

/** Copied from KWSH, but with default max file size from constants */
function createUploader(options: UploaderOptions) {
  options.maxFileSize ??= MAX_FILE_SIZE;

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      const fileTypeConfig = options.fileTypes.find(
        (ft) => ft.fieldName === file.fieldname
      );
      const destination =
        fileTypeConfig?.destination || 'public/uploads/';

      // Create the directory if it doesn't exist
      fs.mkdirSync(destination, { recursive: true });

      cb(null, destination);
    },
    filename: (req, file, cb) => {
      const originalName = path.basename(
        file.originalname,
        path.extname(file.originalname)
      );
      const timestamp = Date.now();
      const fileName = `${originalName}-${timestamp}${path.extname(
        file.originalname
      )}`;
      cb(null, fileName);
    }
  });

  const fileFilter = (
    req: Express.Request,
    file: Express.Multer.File,
    cb: FileFilterCallback
  ) => {
    const fileTypeConfig = options.fileTypes.find(
      (ft) => ft.fieldName === file.fieldname
    );
    if (
      fileTypeConfig &&
      fileTypeConfig.allowedTypes.includes(file.mimetype)
    ) {
      cb(null, true);
    } else {
      cb(
        new Error(
          `Invalid file type for ${
            file.fieldname
          }. Allowed types: ${fileTypeConfig?.allowedTypes.join(', ')}`
        )
      );
    }
  };

  const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: { fileSize: options.maxFileSize }
  });

  const singleUpload = (fieldName: string) => {
    return upload.single(fieldName);
  };

  const multiUpload = () => {
    const fields = options.fileTypes.map((ft) => ({
      name: ft.fieldName,
      maxCount: ft.maxCount || 1
    }));
    return upload.fields(fields);
  };

  return {
    single: singleUpload,
    multi: multiUpload
  };
}

async function deleteFile(filename: string) {
  try {
    const fullPath = path.join(process.cwd(), filename);
    await fsPromises.unlink(fullPath);
  } catch (error) {
    console.warn(
      `Failed deleting file "${filename}"; ignoring...`,
      error
    );
  }
}

export default {
  createUploader,
  deleteFile
};
