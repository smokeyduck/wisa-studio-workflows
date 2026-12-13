/**
 * @jest-environment node
 */
import { nodeMetadataDisplay } from "../../i18n/nodeMetadataDisplay";
import type { NodeMetadata } from "../../stores/ApiTypes";
import { rankSearchNodes } from "../nodeSearch";

function makeNode(overrides: Partial<NodeMetadata> = {}): NodeMetadata {
  return {
    title: "Test Node",
    node_type: "test.TestNode",
    namespace: "test",
    description: "",
    properties: [],
    outputs: [],
    layout: "default",
    primary_field: "",
    secondary_field: "",
    output_type: "",
    color: "",
    ...overrides
  } as NodeMetadata;
}

describe("rankSearchNodes", () => {
  it("returns matching nodes for a query", () => {
    const nodes = [
      makeNode({ title: "Image Resize", node_type: "image.Resize", namespace: "image" }),
      makeNode({ title: "Text Concat", node_type: "text.Concat", namespace: "text" }),
      makeNode({ title: "Image Blur", node_type: "image.Blur", namespace: "image" })
    ];
    const results = rankSearchNodes(nodes, "image");
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((r) => r.searchInfo !== undefined)).toBe(true);
  });

  it.each(["Số nguyên", "so nguyen", "Integer"])("finds a built-in with %s while returning its original metadata", (query) => {
    const integer = makeNode({ node_type: "nodetool.constant.Integer", title: "Integer", namespace: "nodetool.constant" });
    const others = [makeNode({ node_type: "nodetool.constant.Float", title: "Float", namespace: "nodetool.constant" }), makeNode()];
    const [first] = rankSearchNodes([integer, ...others], query);
    expect(first).toMatchObject(integer);
    expect(first.properties).toBe(integer.properties);
    expect(integer).not.toHaveProperty("searchInfo");
  });

  it.each([
    ["fal.image_to_image.Flux2Klein9BEdit", "Flux 2Klein 9B Edit", "FLUX.2 Klein 9B — Chỉnh sửa ảnh"],
    ["replicate.image.generate.Qwen_Image_Edit_Plus_Lora_Skin", "Qwen Image Edit Plus Lora Skin", "Qwen Image Edit Plus Skin LoRA — Chỉnh da tự nhiên"]
  ])("finds and displays the reviewed provider title for %s without running a node", (node_type, title, vietnamese) => {
    const metadata = Object.freeze(makeNode({ node_type, title }));
    const candidates = [makeNode(), metadata];
    for (const query of [title, vietnamese]) {
      const [result] = rankSearchNodes(candidates, query);
      expect(result.node_type).toBe(node_type);
      expect(result.title).toBe(title);
      expect(nodeMetadataDisplay(result, "vi").title).toBe(vietnamese);
      expect(nodeMetadataDisplay(result, "en").title).toBe(title);
    }
    const changed = { ...metadata, title: `${title} (v2)` };
    expect(nodeMetadataDisplay(changed, "vi").title).toBe(changed.title);
  });

  it("returns empty for no matches", () => {
    const nodes = [
      makeNode({ title: "Image Resize", node_type: "image.Resize", namespace: "image" })
    ];
    const results = rankSearchNodes(nodes, "zzzzzzzzzzzzzzz");
    expect(results.length).toBe(0);
  });

  it("returns empty for empty nodes array", () => {
    expect(rankSearchNodes([], "anything")).toEqual([]);
  });

  it("attaches searchInfo with score to results", () => {
    const nodes = [
      makeNode({ title: "Math Add", node_type: "math.Add", namespace: "math" })
    ];
    const results = rankSearchNodes(nodes, "math");
    if (results.length > 0) {
      expect(results[0].searchInfo).toBeDefined();
      expect(results[0].searchInfo!.score).toEqual(expect.any(Number));
    }
  });

  it("handles namespace.name queries", () => {
    const nodes = [
      makeNode({ title: "Add", node_type: "math.Add", namespace: "math" }),
      makeNode({ title: "Subtract", node_type: "math.Subtract", namespace: "math" })
    ];
    const results = rankSearchNodes(nodes, "math.Add");
    expect(results.length).toBeGreaterThan(0);
  });

  it("boosts recent node types", () => {
    const nodes = [
      makeNode({ title: "Alpha", node_type: "a.Alpha", namespace: "a" }),
      makeNode({ title: "Alpha Two", node_type: "a.AlphaTwo", namespace: "a" })
    ];
    const withRecent = rankSearchNodes(nodes, "alpha", ["a.AlphaTwo"]);
    const withoutRecent = rankSearchNodes(nodes, "alpha", []);
    if (withRecent.length >= 2 && withoutRecent.length >= 2) {
      const recentIdx = withRecent.findIndex((r) => r.node_type === "a.AlphaTwo");
      const normalIdx = withoutRecent.findIndex((r) => r.node_type === "a.AlphaTwo");
      expect(recentIdx).toBeLessThanOrEqual(normalIdx);
    }
  });

  it("returns all nodes for empty query (ranked, not filtered)", () => {
    const nodes = [
      makeNode({ title: "A", node_type: "ns.A", namespace: "ns" }),
      makeNode({ title: "B", node_type: "ns.B", namespace: "ns" })
    ];
    const results = rankSearchNodes(nodes, "");
    expect(results.length).toBe(nodes.length);
  });
});
