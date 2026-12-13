import type { NodeMetadata } from "../stores/ApiTypes";
import { formatNamespaceSegment } from "./namespaceDisplaySource";
import viNodeMetadata from "./nodeMetadataVi.json";
import { lazyNodeAsset } from "./lazyNodeAsset";

type NodeCopy = Pick<NodeMetadata, "node_type" | "title" | "description">;
type ReviewedCopy = readonly [source: string, translated: string];
interface NodeDisplayCopy {
  title?: ReviewedCopy;
}
type DescriptionCopy = Readonly<Record<string, ReviewedCopy>>;

const nodeDescriptions = lazyNodeAsset<DescriptionCopy>(async () =>
  (await import("./nodeDescriptionsVi.json")).default as unknown as DescriptionCopy
);
export const useNodeDescriptions = nodeDescriptions.useAsset;

const nodeCopy = viNodeMetadata.nodes as unknown as Readonly<Record<string, NodeDisplayCopy>>;
const namespaces = viNodeMetadata.namespaces as unknown as Readonly<Record<string, ReviewedCopy>>;
const snippetCategories: Readonly<Record<string, string>> = viNodeMetadata.snippetCategories;

function ownValue<T>(record: Readonly<Record<string, T>>, key: string): T | undefined {
  return Object.hasOwn(record, key) ? record[key] : undefined;
}

function reviewedText(copy: ReviewedCopy | undefined, source: string): string {
  return copy?.[0] === source ? copy[1] : source;
}

const VI_CORE_NODES = new Map<string, { title: string; description: string }>([
  ["nodetool.constant.Bool", {
    title: "Giá trị đúng/sai",
    description: "Cung cấp một giá trị đúng hoặc sai cố định cho quy trình.\nlogic, điều kiện, cờ\n\nUse cases:\n- Chọn nhánh trong nút điều kiện\n- Bật hoặc tắt một tính năng\n- Đặt giá trị đúng/sai mặc định cho cấu hình"
  }],
  ["nodetool.constant.Integer", {
    title: "Số nguyên",
    description: "Cung cấp một số nguyên cố định cho quy trình.\nsố, số nguyên\n\nUse cases:\n- Đặt tham số cho phép tính\n- Xác định số lượng, chỉ mục hoặc kích thước\n- Truyền đầu vào dạng số cố định cho nút xử lý"
  }],
  ["nodetool.constant.Float", {
    title: "Số thực",
    description: "Cung cấp một số dấu phẩy động cố định cho quy trình.\nsố, số thập phân, số thực\n\nUse cases:\n- Đặt tham số cho phép tính\n- Xác định ngưỡng hoặc giới hạn\n- Truyền đầu vào dạng số cố định cho nút xử lý"
  }],
  ["nodetool.constant.String", {
    title: "Chuỗi văn bản",
    description: "Cung cấp một chuỗi văn bản cố định cho quy trình.\nvăn bản, chuỗi, ký tự\n\nUse cases:\n- Truyền văn bản cố định cho nút xử lý\n- Xác định nhãn, mã định danh hoặc tên\n- Đặt văn bản mặc định cho cấu hình"
  }],
  ["nodetool.constant.List", {
    title: "Danh sách",
    description: "Cung cấp một danh sách cố định cho quy trình.\nmảng, dãy, tập hợp\n\nUse cases:\n- Lưu nhiều giá trị cùng loại\n- Cung cấp dữ liệu đầu vào có thứ tự\n- Xác định dãy giá trị để các nút khác duyệt qua"
  }],
  ["nodetool.constant.Dict", {
    title: "Từ điển dữ liệu",
    description: "Cung cấp một từ điển cố định cho quy trình.\ntừ điển, khóa và giá trị, ánh xạ\n\nUse cases:\n- Lưu thiết lập cấu hình\n- Cung cấp dữ liệu đầu vào có cấu trúc\n- Xác định bộ tham số cho các nút khác"
  }],
  ["nodetool.constant.Audio", {
    title: "Âm thanh",
    description: "Cung cấp một tệp âm thanh cố định cho quy trình.\nâm thanh, tệp, MP3, WAV\n\nUse cases:\n- Truyền âm thanh cố định cho nút xử lý âm thanh\n- Tham chiếu một tệp âm thanh cụ thể\n- Đặt âm thanh mặc định để kiểm thử hoặc minh họa"
  }],
  ["nodetool.constant.Image", {
    title: "Hình ảnh",
    description: "Cung cấp một tệp hình ảnh cố định cho quy trình.\nảnh, hình ảnh\n\nUse cases:\n- Truyền hình ảnh cố định cho nút xử lý ảnh\n- Tham chiếu một tệp ảnh cụ thể\n- Đặt hình ảnh mặc định để kiểm thử hoặc minh họa"
  }],
  ["nodetool.input.ImageInput", {
    title: "Đầu vào hình ảnh",
    description: "Nhận hình ảnh qua tham chiếu ImageRef. Quy trình có thể hiển thị, phân tích hoặc xử lý dữ liệu ảnh bằng mô hình thị giác.\nđầu vào, tham số, hình ảnh, đồ họa, tư liệu"
  }],
  ["nodetool.input.StringInput", {
    title: "Đầu vào văn bản",
    description: "Nhận một chuỗi văn bản làm tham số cho quy trình.\nđầu vào, tham số, chuỗi, văn bản, nhãn, tên, giá trị\n\nUse cases:\n- Đặt tên cho một thực thể hoặc tiến trình\n- Đặt nhãn cho một thành phần hoặc đầu ra\n- Nhập từ khóa hoặc cụm từ tìm kiếm ngắn\n- Cung cấp giá trị cấu hình đơn giản, chẳng hạn như khóa API hoặc tên mô hình\n- Dùng DocumentFileInput nếu cần nhập văn bản nhiều dòng hoặc nội dung tệp"
  }]
]);

/** Return display text only. Never write localized values into metadata or graph data. */
export function nodeMetadataDisplay(
  node: NodeCopy,
  locale: string | undefined,
  descriptions?: DescriptionCopy
): Pick<NodeCopy, "title" | "description"> {
  if (locale !== "vi") {
    return node;
  }
  const copy = ownValue(nodeCopy, node.node_type);
  const title = reviewedText(copy?.title, node.title);
  const reviewedDescription = descriptions ? ownValue(descriptions, node.node_type) : undefined;
  const description = reviewedDescription
    ? (reviewedDescription[0] === node.description
      ? VI_CORE_NODES.get(node.node_type)?.description ?? reviewedDescription[1]
      : node.description)
    : node.description;
  return title === node.title && description === node.description ? node : { title, description };
}

/** The namespace path stays English for grouping, selection and node identity. */
export function nodeNamespaceLabel(path: readonly string[], locale: string | undefined): string {
  const source = formatNamespaceSegment(path.at(-1) ?? "");
  return locale === "vi" ? reviewedText(ownValue(namespaces, path.join(".")), source) : source;
}

export function nodeNamespaceCaption(namespace: string, locale: string | undefined): string {
  if (locale !== "vi" || !namespace) {
    return namespace;
  }
  const parts = namespace.split(".");
  const labels = parts.map((part, index) => {
    const copy = ownValue(namespaces, parts.slice(0, index + 1).join("."));
    return copy ? reviewedText(copy, formatNamespaceSegment(part)) : part;
  });
  return labels.some((label, index) => label !== parts[index]) ? labels.join(" › ") : namespace;
}

export function snippetCategoryDisplay(source: string, locale: string | undefined): string {
  return (locale === "vi" ? ownValue(snippetCategories, source) : undefined) ?? source;
}
