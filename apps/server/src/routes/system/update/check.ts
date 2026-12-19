import u from "@/utils";
import { Router } from "express";
import { success } from "@/lib/responseFormat";

const router = Router();

export default router.post("/", async (req, res) => {
  res.set("Cache-Control", "no-store");
  res.json(success(await u.updateProbe.checkForUpdates({ force: true, req })));
});
