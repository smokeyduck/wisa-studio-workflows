import JsonLd from "../../components/JsonLd";
import type { Metadata } from "next";
import { languageAlternates } from "@/i18n/routes";

const TITLE = "Wisa Cloud (Alpha) | The Wisa workspace in your browser";
const DESCRIPTION =
  "Try Wisa in your browser without installing it. The same agent and editors, with projects stored online. Cloud is in alpha. Use Wisa for paid work.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  metadataBase: new URL("https://nodetool.ai"),
  alternates: {
    canonical: "/cloud",
    languages: languageAlternates("/cloud"),
  },
  keywords: [
    "Wisa Cloud",
    "agent-first workspace",
    "browser AI agent",
    "hosted AI workflows",
    "browser AI workflow builder",
    "BYOK AI",
    "no GPU AI",
    "team AI workflows",
    "managed AI platform",
    "open source SaaS",
    "OpenAI workflow",
    "Anthropic Claude workflow",
  ],
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "https://nodetool.ai/cloud",
    siteName: "Wisa",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function CloudLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "Wisa Cloud",
          description:
            "The hosted browser edition of Wisa for evaluation and lightweight access while in alpha. Use Wisa for production work.",
          applicationCategory: "MultimediaApplication",
          operatingSystem: "Web browser",
          url: "https://nodetool.ai/cloud",
          softwareVersion: "alpha",
          license: "https://github.com/nodetool-ai/nodetool/blob/main/LICENSE.txt",
          author: { "@type": "Organization", name: "Wisa", url: "https://nodetool.ai" },
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://nodetool.ai" },
            { "@type": "ListItem", position: 2, name: "Cloud", item: "https://nodetool.ai/cloud" },
          ],
        }}
      />
      {children}
    </>
  );
}
