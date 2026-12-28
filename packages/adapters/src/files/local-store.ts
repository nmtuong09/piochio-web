import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve } from "node:path";

export type FileStore = {
  get(key: string): Promise<Uint8Array | null>;
  put(key: string, bytes: Uint8Array): Promise<void>;
  delete(key: string): Promise<void>;
};

/** Kho file là một thư mục trên máy. Khóa không được trỏ ra ngoài thư mục. */
export function localFileStore(root: string): FileStore {
  const pathOf = (key: string) => {
    const path = resolve(root, key);
    const inside = relative(resolve(root), path);
    if (!inside || inside.startsWith("..") || isAbsolute(inside)) {
      throw new Error("Khóa file không hợp lệ");
    }
    return path;
  };
  return {
    async get(key) {
      try {
        return await readFile(pathOf(key));
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw error;
      }
    },
    async put(key, bytes) {
      const path = pathOf(key);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, bytes);
    },
    async delete(key) {
      await rm(pathOf(key), { force: true });
    },
  };
}
