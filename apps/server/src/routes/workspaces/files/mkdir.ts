import { lstat, mkdir } from "@toonflow/file";
import { Router } from "express";
import { z } from "zod";
import u from "@/utils";
import { validateFields } from "@/lib/middleware";
import { success } from "@/lib/responseFormat";

const router = Router();

export default router.post("/", validateFields({ directory: z.string().min(1).max(4096), path: z.string().max(4096) }), async (req, res) => {
  const { directory, path } = await u.workspaceFile.resolveWorkspaceFile(req, req.body.directory, req.body.path);
  u.workspaceFile.protectWorkspaceRoot(directory, path);
  // 目录已存在时直接回 EEXIST：其他任务正在写目录内的文件时会占用锁，不能让“确认 assets 存在”误报文件正在使用。
  const existing = await lstat(path).catch((error: NodeJS.ErrnoException) => { if (error.code !== "ENOENT") throw error; });
  if (existing) throw Object.assign(new Error("已存在同名文件或目录"), { status: 409, code: "EEXIST" });
  const release = u.workspaceFile.lockWorkspaceFiles([path]);
  try { await mkdir(path); }
  finally { release(); }
  res.json(success());
});
