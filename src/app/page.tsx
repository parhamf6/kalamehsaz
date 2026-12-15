import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import Solver from "@/components/Solver";
import { dataManifest } from "@/lib/manifest";
import {
  SITE_ALTERNATE_NAMES,
  SITE_AUTHOR,
  SITE_DESCRIPTION,
  SITE_NAME,
} from "@/lib/site";

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: SITE_NAME,
      alternateName: SITE_ALTERNATE_NAMES,
      inLanguage: "fa-IR",
    },
    {
      "@type": "WebApplication",
      name: SITE_NAME,
      alternateName: SITE_ALTERNATE_NAMES,
      applicationCategory: "GameApplication",
      operatingSystem: "Web",
      browserRequirements: "requires JavaScript",
      inLanguage: "fa-IR",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: 0, priceCurrency: "IRR" },
      description: SITE_DESCRIPTION,
      author: {
        "@type": "Person",
        name: SITE_AUTHOR.name,
        url: SITE_AUTHOR.url,
      },
    },
  ],
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <SiteHeader total={dataManifest.total} />
      <Solver total={dataManifest.total} />
      <SiteFooter total={dataManifest.total} />
    </>
  );
}
