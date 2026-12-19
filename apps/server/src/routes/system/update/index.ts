import u from "@/utils";
import { Router } from "express";
import { success } from "@/lib/responseFormat";

const router = Router();

export default router.get("/", async (_req, res) => {
  res.set("Cache-Control", "no-store");
  res.json(success(await u.updateProbe.getCachedUpdateState({ triggerIfIdle: true })));
});
