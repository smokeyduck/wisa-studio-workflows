import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import { createAppI18n } from "../../../i18n/i18n";
import type { Property } from "../../../stores/ApiTypes";
import EnumProperty from "../EnumProperty";

jest.mock("../../node/PropertyLabel", () => ({
  __esModule: true,
  default: () => null
}));
jest.mock("../../inputs/Select", () => ({
  __esModule: true,
  default: ({
    value,
    options,
    onChange
  }: {
    value: string;
    options: { value: string; label: string }[];
    onChange: (value: string) => void;
  }) => (
    <div>
      <span data-testid="selected">
        {options.find((option) => option.value === value)?.label ?? "Select…"}
      </span>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}));

const intEnum = {
  name: "scale",
  type: {
    type: "enum",
    optional: false,
    values: [0, 2, 4],
    type_args: []
  },
  required: false
} as unknown as Property;

describe("EnumProperty", () => {
  it("shows a numeric value as selected, including 0", () => {
    const { rerender } = render(
      <EnumProperty
        property={intEnum}
        value={2}
        nodeType="nodetool.image.Upscale"
        nodeId="n1"
        propertyIndex="0"
        onChange={jest.fn()}
      />
    );
    expect(screen.getByTestId("selected")).toHaveTextContent("2");

    rerender(
      <EnumProperty
        property={intEnum}
        value={0}
        nodeType="nodetool.image.Upscale"
        nodeId="n1"
        propertyIndex="0"
        onChange={jest.fn()}
      />
    );
    expect(screen.getByTestId("selected")).toHaveTextContent("0");
  });

  it("writes the declared numeric value, not its string", () => {
    const onChange = jest.fn();
    render(
      <EnumProperty
        property={intEnum}
        value={2}
        nodeType="nodetool.image.Upscale"
        nodeId="n1"
        propertyIndex="0"
        onChange={onChange}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "4" }));
    expect(onChange).toHaveBeenCalledWith(4);
  });

  it("shows ComfyUI model and sampler names exactly as ComfyUI lists them", () => {
    const comfyEnum = {
      name: "ckpt_name",
      type: {
        type: "enum",
        optional: false,
        values: ["juggernautXL_ragnarokBy.safetensors", "dpmpp_2m_sde"],
        type_args: []
      },
      required: true
    } as unknown as Property;
    render(
      <EnumProperty
        property={comfyEnum}
        value="juggernautXL_ragnarokBy.safetensors"
        nodeType="comfy.CheckpointLoaderSimple"
        nodeId="n1"
        propertyIndex="0"
        onChange={jest.fn()}
      />
    );
    expect(screen.getByTestId("selected")).toHaveTextContent(
      "juggernautXL_ragnarokBy.safetensors"
    );
    expect(screen.getByRole("button", { name: "dpmpp_2m_sde" })).toBeInTheDocument();
  });

  it("localizes reviewed captions only, leaving values and mismatched paths intact", async () => {
    const locale = createAppI18n("vi");
    const onChange = jest.fn();
    const property = {
      name: "line_mode",
      type: { type: "enum", optional: false, type_args: [] },
      json_schema_extra: { values: ["single_line", "multi_line"] },
      required: false
    } satisfies Property;
    const original = JSON.stringify(property);
    const view = (source: Property) => (
      <I18nextProvider i18n={locale}>
        <EnumProperty property={source} value="single_line" nodeType="nodetool.input.StringInput" nodeId="n1" propertyIndex="0" onChange={onChange} />
      </I18nextProvider>
    );
    const { rerender } = render(view(property));
    expect(await screen.findByRole("button", { name: "Một dòng" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Nhiều dòng" }));
    expect(onChange).toHaveBeenCalledWith("multi_line");
    expect(JSON.stringify(property)).toBe(original);
    await act(() => locale.changeLanguage("en"));
    expect(screen.getByRole("button", { name: "Single Line" })).toBeVisible();
    await act(() => locale.changeLanguage("vi"));
    rerender(view({ ...property, type: { ...property.type, values: ["single_line", "multi_line"] } }));
    expect(screen.getByRole("button", { name: "Single Line" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Một dòng" })).toBeNull();
  });

  it("switches a supplemented Blender caption without changing the selected value", async () => {
    const locale = createAppI18n("en");
    const onChange = jest.fn();
    const property = {
      name: "camera_mode",
      title: "Camera Mode",
      type: { type: "enum", optional: false, type_args: [], values: ["auto", "scene", "orbit"] },
      required: false
    } satisfies Property;
    const original = JSON.stringify(property);
    render(
      <I18nextProvider i18n={locale}>
        <EnumProperty property={property} value="scene" nodeType="nodetool.blender.RenderAnimation" nodeId="n1" propertyIndex="1" onChange={onChange} />
      </I18nextProvider>
    );
    expect(screen.getByTestId("selected")).toHaveTextContent("scene");
    await act(() => locale.changeLanguage("vi"));
    expect(await screen.findByRole("button", { name: "Quay quanh chủ thể" })).toBeVisible();
    expect(screen.getByTestId("selected")).toHaveTextContent("Dùng máy quay của cảnh");
    fireEvent.click(screen.getByRole("button", { name: "Quay quanh chủ thể" }));
    expect(onChange).toHaveBeenCalledWith("orbit");
    await act(() => locale.changeLanguage("en"));
    expect(screen.getByTestId("selected")).toHaveTextContent("scene");
    expect(JSON.stringify(property)).toBe(original);
  });

  it("displays an unconfirmed provider option verbatim and still writes its exact value", async () => {
    const locale = createAppI18n("en");
    const onChange = jest.fn();
    const property = {
      name: "multi_image_strategy",
      type: { type: "enum", optional: false, type_args: [], values: ["average_right", "adaptive_guidance_weight"] },
      required: false
    } satisfies Property;
    const view = (source: Property) => (
      <I18nextProvider i18n={locale}>
        <EnumProperty property={source} value="average_right" nodeType="fal.image_to_3d.Reconviagen05" nodeId="n1" propertyIndex="5" onChange={onChange} />
      </I18nextProvider>
    );
    const { rerender } = render(view(property));
    expect(screen.getByTestId("selected")).toHaveTextContent("average_right");
    await act(() => locale.changeLanguage("vi"));
    fireEvent.click(screen.getByRole("button", { name: "average_right" }));
    expect(onChange).toHaveBeenCalledWith("average_right");
    expect(JSON.stringify(property.type.values)).toBe('["average_right","adaptive_guidance_weight"]');
    rerender(view({ ...property, type: { ...property.type, values: ["adaptive_guidance_weight", "average_right"] } }));
    expect(screen.getByTestId("selected")).toHaveTextContent("Average Right");
  });

  it("still words snake_case values of other nodes", () => {
    const plain = {
      name: "mode",
      type: { type: "enum", optional: false, values: ["fast_mode"], type_args: [] },
      required: true
    } as unknown as Property;
    render(
      <EnumProperty
        property={plain}
        value="fast_mode"
        nodeType="nodetool.image.Upscale"
        nodeId="n1"
        propertyIndex="0"
        onChange={jest.fn()}
      />
    );
    expect(screen.getByTestId("selected")).toHaveTextContent("Fast Mode");
  });
});
