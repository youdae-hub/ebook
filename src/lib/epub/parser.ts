import AdmZip from "adm-zip";
import { DOMParser } from "@xmldom/xmldom";

export interface EpubMetadata {
  title: string;
  author: string | null;
  description: string | null;
  language: string | null;
  publisher: string | null;
  coverImagePath: string | null;
}

export function parseEpubMetadata(buffer: Buffer): EpubMetadata {
  const zip = new AdmZip(buffer);

  const containerXml = zip.readAsText("META-INF/container.xml");
  const parser = new DOMParser();
  const containerDoc = parser.parseFromString(containerXml, "text/xml");

  const rootfileEl = containerDoc.getElementsByTagName("rootfile")[0];
  const opfPath = rootfileEl?.getAttribute("full-path");
  if (!opfPath) throw new Error("Invalid EPUB: no OPF path found");

  const opfXml = zip.readAsText(opfPath);
  const opfDoc = parser.parseFromString(opfXml, "text/xml");

  const getMetaContent = (tagName: string): string | null => {
    const elements = opfDoc.getElementsByTagNameNS(
      "http://purl.org/dc/elements/1.1/",
      tagName
    );
    return elements[0]?.textContent?.trim() || null;
  };

  const title = getMetaContent("title") || "Untitled";
  const author = getMetaContent("creator");
  const description = getMetaContent("description");
  const language = getMetaContent("language");
  const publisher = getMetaContent("publisher");

  let coverImagePath: string | null = null;

  const metaTags = opfDoc.getElementsByTagName("meta");
  let coverId: string | null = null;
  for (let i = 0; i < metaTags.length; i++) {
    const meta = metaTags[i];
    if (meta?.getAttribute("name") === "cover") {
      coverId = meta.getAttribute("content");
      break;
    }
  }

  if (coverId) {
    const items = opfDoc.getElementsByTagName("item");
    const opfDir = opfPath.includes("/")
      ? opfPath.substring(0, opfPath.lastIndexOf("/") + 1)
      : "";
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item?.getAttribute("id") === coverId) {
        const href = item.getAttribute("href");
        if (href) coverImagePath = opfDir + href;
        break;
      }
    }
  }

  return { title, author, description, language, publisher, coverImagePath };
}

export function extractCoverImage(
  buffer: Buffer,
  coverPath: string
): Buffer | null {
  const zip = new AdmZip(buffer);
  const entry = zip.getEntry(coverPath);
  if (!entry) return null;
  return entry.getData();
}
