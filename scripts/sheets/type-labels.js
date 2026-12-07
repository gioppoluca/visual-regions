import { visualRegistry } from "../core/registry.js";
/** Localize only options belonging to this module; never rename saved documents. */
export function localizeVisualTypeOptions(element) {
  const selects = new Set();
  for (const option of element.querySelectorAll("select option")) {
    const label = visualRegistry.getLabel(option.value);
    if (label) {
      option.textContent = label;
      option.label = label;
      const select = option.closest?.("select");
      if (select && !select.disabled) {
        option.hidden = option.disabled = !visualRegistry.isEnabled(option.value);
        selects.add(select);
      }
    }
  }
  for (const select of selects) {
    if (select.selectedOptions[0]?.disabled) {
      select.value = Array.from(select.options).find(option => !option.disabled)?.value ?? "";
    }
  }
}
