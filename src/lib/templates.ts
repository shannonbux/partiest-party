type TemplateContext = {
  firstName?: string;
  eventTitle?: string;
  eventDate?: string;
  eventTime?: string;
  eventDetails?: string;
};

const PLACEHOLDERS: Array<keyof TemplateContext> = [
  "firstName",
  "eventTitle",
  "eventDate",
  "eventTime",
  "eventDetails",
];

export function renderTemplate(template: string, ctx: TemplateContext): string {
  let out = template;
  for (const key of PLACEHOLDERS) {
    const token = `{${key}}`;
    const value = (ctx[key] ?? "").toString();
    out = out.split(token).join(value);
  }
  // Normalize whitespace a bit (helpful for designer iteration)
  out = out.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return out;
}

