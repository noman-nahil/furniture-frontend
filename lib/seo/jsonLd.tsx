export * from "./structuredData";

type JsonLdValue = Record<string, unknown> | Record<string, unknown>[];

/** Safe JSON-LD script tag for App Router server components. */
export function JsonLd({ data }: { data: JsonLdValue }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
