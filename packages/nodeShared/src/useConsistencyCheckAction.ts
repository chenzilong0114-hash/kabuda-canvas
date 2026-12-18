import { inject, nextTick } from "vue";
import { useNode, useVueFlow } from "@vue-flow/core";
import { ElMessage } from "element-plus";
import { useNodeInputs } from "@toonflow/nodes-scaffold/runtime";

export function useConsistencyCheckAction(defaultRole: "anchor" | "candidate") {
  const { id, node } = useNode();
  const flow = useVueFlow();
  const inputs = useNodeInputs(flow);
  const batchHistory = inject<(action: () => Promise<void>) => Promise<void>>("batchCanvasHistory", action => action());

  return async function sendToConsistencyCheck() {
    const type = "remote-consistencyCheckNode";
    if (!flow.nodeTypes?.value?.[type]) {
      throw new Error("请先启用「一致性检查」节点插件");
    }

    const upstreamImages = inputs.getTargetSources(id, "in").filter(({ handle }) =>
      Array.isArray(handle.dataType) ? handle.dataType.includes("IMAGE") : handle.dataType === "IMAGE",
    );

    // 查找画布上已有的最近一致性检查节点，若无则新建一个在当前节点右侧
    const existingNodes = flow.getNodes.value.filter(item => item.type === type);
    const existingTarget = existingNodes.find(item => item.selected) ?? existingNodes.at(-1);

    await batchHistory(async () => {
      let targetId = existingTarget?.id ?? "";
      if (!targetId) {
        targetId = crypto.randomUUID();
        const x = node.computedPosition.x + (node.dimensions.width || 340) + 88;
        let y = node.computedPosition.y;
        for (const other of [...flow.getNodes.value].sort((a, b) => a.computedPosition.y - b.computedPosition.y)) {
          const pos = other.computedPosition;
          if (pos.x < x + 380 && pos.x + (other.dimensions.width || 320) > x && pos.y < y + 320 && pos.y + (other.dimensions.height || 300) > y) {
            y = pos.y + (other.dimensions.height || 300) + 44;
          }
        }
        flow.addNodes({
          id: targetId,
          type,
          position: { x, y },
          data: { label: "一致性检查" },
        });
      }

      const existingEdges = flow.getEdges.value.filter(edge => edge.target === targetId);
      const hasAnchor = existingEdges.some(edge => edge.targetHandle === "anchor");
      const edgesToAdd = [];

      if (defaultRole === "candidate") {
        // 自动将当前生图节点的上游参考图接入 anchor（若尚未接入）
        for (const src of upstreamImages) {
          const already = existingEdges.some(
            e => e.source === src.node.id && e.sourceHandle === src.handle.id && e.targetHandle === "anchor",
          );
          if (!already) {
            edgesToAdd.push({
              id: crypto.randomUUID(),
              source: src.node.id,
              sourceHandle: src.handle.id,
              target: targetId,
              targetHandle: "anchor",
            });
          }
        }
        const alreadyCandidate = existingEdges.some(
          e => e.source === id && e.sourceHandle === "image" && e.targetHandle === "candidate",
        );
        if (!alreadyCandidate) {
          edgesToAdd.push({
            id: crypto.randomUUID(),
            source: id,
            sourceHandle: "image",
            target: targetId,
            targetHandle: "candidate",
          });
        }
      } else {
        const handleToUse = !hasAnchor ? "anchor" : "candidate";
        const alreadyLinked = existingEdges.some(e => e.source === id && e.sourceHandle === "image");
        if (!alreadyLinked) {
          edgesToAdd.push({
            id: crypto.randomUUID(),
            source: id,
            sourceHandle: "image",
            target: targetId,
            targetHandle: handleToUse,
          });
        }
      }

      if (edgesToAdd.length) flow.addEdges(edgesToAdd);
      await nextTick();
    });

    ElMessage.success(existingTarget ? "已连入「一致性检查」节点" : "已创建并连入「一致性检查」节点");
  };
}
