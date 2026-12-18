import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "नशे की आदत कम करने में आयुर्वेदिक सहायता | नो एडिक्शन पाउडर | COD",
  description:
    "गुटखा, तंबाकू, बीड़ी, सिगरेट व शराब की आदत कम करने में सहायक आयुर्वेदिक हर्बल प्रोग्राम। नो एडिक्शन पाउडर। घर बैठे COD पर, पूरे भारत में।",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  maximumScale: 5,
  themeColor: "#39593d",
};

// Meta dataset (Pixel) for desipowerhub.com. Always loaded; IDs in
// NEXT_PUBLIC_FB_PIXEL_IDS are added to it (duplicates are ignored).
const DESIPOWERHUB_DATASET_ID = "3067255646983371";

const PIXEL_IDS = Array.from(
  new Set(
    [DESIPOWERHUB_DATASET_ID, ...(process.env.NEXT_PUBLIC_FB_PIXEL_IDS || "").split(",")]
      .map((s) => s.trim())
      .filter((s) => /^\d+$/.test(s)),
  ),
);

const pixelScript = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
document,'script','https://connect.facebook.net/en_US/fbevents.js');
${PIXEL_IDS.map((id) => `fbq('init','${id}');`).join("")}fbq('track','PageView');`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi">
      <head>
        <meta property="og:type" content="product" />
        <meta property="og:title" content="नशे की आदत कम करने में आयुर्वेदिक सहायता | नो एडिक्शन पाउडर" />
        <meta
          property="og:description"
          content="गुटखा, तंबाकू, बीड़ी, सिगरेट व शराब की आदत कम करने में सहायक आयुर्वेदिक हर्बल प्रोग्राम। घर बैठे COD पर, पूरे भारत में।"
        />
        <meta property="og:image" content="https://www.desipowerhub.com/assets/no-addiction-powder.jpg" />
        <meta property="og:url" content="https://www.desipowerhub.com/" />
        <meta property="og:site_name" content="RRR HERBS" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="नशे की आदत कम करने में आयुर्वेदिक सहायता" />
        <meta name="twitter:image" content="https://www.desipowerhub.com/assets/no-addiction-powder.jpg" />
        {PIXEL_IDS.length > 0 && (
          <>
            <script dangerouslySetInnerHTML={{ __html: pixelScript }} />
            <noscript>
              {PIXEL_IDS.map((id) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={id}
                  height="1"
                  width="1"
                  style={{ display: "none" }}
                  alt=""
                  src={`https://www.facebook.com/tr?id=${id}&ev=PageView&noscript=1`}
                />
              ))}
            </noscript>
          </>
        )}
      </head>
      <body>{children}</body>
    </html>
  );
}
