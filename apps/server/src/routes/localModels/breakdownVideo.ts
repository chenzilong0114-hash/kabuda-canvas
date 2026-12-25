import { z } from "zod";
import { mediaModelRoute } from "@/lib/mediaModelRequest";
import u from "@/utils";

const time = z.number().min(0).max(86400);
const options = z.discriminatedUnion("operation", [
  z.strictObject({ operation: z.literal("breakdown"), method: z.enum(["auto", "adaptive", "content", "beat"]), threshold: z.number().positive().max(255),
    minSceneSeconds: z.number().min(0).max(60), frames: z.boolean(), clips: z.boolean(), audio: z.boolean() }),
  z.strictObject({ operation: z.literal("strips"), shots: z.array(z.strictObject({ index: z.int().positive(), times: z.array(time).min(1).max(3) })).min(1).max(1000) }),
  z.strictObject({ operation: z.literal("compose"), sound: z.boolean(), shots: z.array(z.strictObject({
    path: z.string().min(1).max(4096), kind: z.enum(["image", "video"]), start: time, end: time })).min(1).max(1000) }),
]);
export type BreakdownOptions = z.infer<typeof options>;

export default mediaModelRoute(options, u.breakdownWorkspaceVideo);
