import { visualRegistry } from "../core/registry.js";
/** Localize only options belonging to this module; never rename saved documents. */
export function localizeVisualTypeOptions(element) {
  for (const option of element.querySelectorAll("select option")) {
    const label = visualRegistry.getLabel(option.value);
    if (label) {
      option.textContent = label;
      option.label = label;
    }
  }
}
