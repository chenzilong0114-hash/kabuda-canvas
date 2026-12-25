import { Router } from "express";
import { z } from "zod";
import { validateFields } from "@/lib/middleware";
import u from "@/utils";

export default Router().post("/", validateFields({
  directory: z.string().min(1).max(4096), source: z.string().min(1).max(4096),
}), async (req, res) => {
  u.mcpControl.assertAppRequest(req);
  const { directory, source } = req.body;
  const controller = new AbortController();
  const abort = () => controller.abort();
  res.once("close", abort);
  try {
    const root = await u.workspace.resolveWorkspace(req, directory);
    const report = await u.checkWorkspaceMotion(root, source, controller.signal);
    res.set("Cache-Control", "no-store").json(report);
  } finally { res.off("close", abort); }
});
