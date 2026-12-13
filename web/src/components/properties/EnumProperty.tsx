import React, { memo, useCallback, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { PropertyProps } from "../node/PropertyInput";
import isEqual from "../../utils/isEqual";
import Select from "../inputs/Select";
import PropertyLabel from "../node/PropertyLabel";
import { isString } from "../../utils/typePredicates";
import { isComfyNodeType } from "@nodetool-ai/protocol";
import { nodeEnumDisplay, nodeEnumValues, nodeFieldDisplay, useNodeFields } from "../../i18n/nodeFieldDisplay";

const formatEnumLabel = (value: string | number): string => {
  if (!isString(value)) {
    return value.toString();
  }

  if (!value.includes("_")) {
    return value;
  }

  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const EnumProperty: React.FC<PropertyProps<string | number>> = ({
  property,
  propertyIndex,
  nodeType,
  value,
  onChange,
  tabIndex,
  changed,
  isDynamicProperty
}) => {
  const { t, i18n } = useTranslation("translation", { keyPrefix: "i18n-next40" });
  const id = useMemo(
    () => `enum-${property.name}-${propertyIndex}`,
    [property.name, propertyIndex]
  );

  const { sourceIndex, values } = useMemo(() => nodeEnumValues(property), [property]);

  // ComfyUI file and sampler names stay verbatim.
  const verbatim = isComfyNodeType(nodeType);
  const fields = useNodeFields(i18n.language, !verbatim && !isDynamicProperty);
  const label = nodeFieldDisplay(fields, nodeType, "properties", property).label;
  const options = useMemo(() => {
    return values?.map((val, index) => ({
      label: verbatim
        ? String(val)
        : (isDynamicProperty ? undefined : nodeEnumDisplay(fields, nodeType, property.name, sourceIndex, index, val)) ?? formatEnumLabel(val),
      value: String(val)
    })) || [];
  }, [values, verbatim, fields, nodeType, property.name, sourceIndex, isDynamicProperty]);

  // Select works on strings. Map the picked option back to the declared value
  // so an int enum such as [2, 4] keeps writing numbers.
  const handleChange = useCallback(
    (next: string) => {
      const match = values?.find((val) => String(val) === next);
      onChange(match ?? next);
    },
    [values, onChange]
  );

  return (
    <div className="enum-property">
      <PropertyLabel
        name={property.name}
        displayName={label}
        description={property.description}
        id={id}
      />
      <Select
        value={value === undefined || value === null ? "" : String(value)}
        onChange={handleChange}
        options={options}
        label={label ?? property.name}
        placeholder={t("property.select")}
        tabIndex={tabIndex}
        changed={changed}
      />
    </div>
  );
};

export default memo(EnumProperty, isEqual);
