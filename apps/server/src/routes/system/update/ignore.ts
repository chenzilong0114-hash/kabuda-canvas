import u from "@/utils";
import { Router } from "express";
import { z } from "zod";
import { validateFields } from "@/lib/middleware";
import { success } from "@/lib/responseFormat";

const router = Router();

export default router.post("/", validateFields({
  version: z.string().max(64),
}), async (req, res) => {
  const user = u.multiTenant.requestIdentity(req);
  if (res.locals.multiTenantWeb === true && user?.role === "user") {
    throw Object.assign(new Error("当前账号无权修改更新提醒设置"), { status: 403 });
  }
  res.set("Cache-Control", "no-store");
  res.json(success(await u.updateProbe.setIgnoredUpdateVersion(req.body.version)));
});
