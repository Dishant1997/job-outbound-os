/**
 * Replaces `{{token}}` placeholders with values from `vars`. Unknown tokens become empty strings.
 */
export function interpolateTemplate(
  template: string,
  vars: Record<string, string>,
): string {
  return template.replace(/\{\{\s*([\w]+)\s*\}\}/g, (_, key: string) => {
    const v = vars[key];
    return v !== undefined && v !== null ? v : "";
  });
}
