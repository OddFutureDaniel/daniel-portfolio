// Portfolio entries live in content/projects.json, which is edited from
// the admin page at /admin. This file only types and tidies that data.
import data from "@/content/projects.json";

export type ProjectCarouselItem = {
  type: "image" | "video";
  src: string;
  alt?: string;
  poster?: string;

  // Left out for images: the slot then takes the image's own shape, so
  // tall screenshots show in full instead of being cropped.
  frameWidth?: number;
  imageWidth?: number;

  mobile?: {
    frameWidth?: number;
    imageWidth?: number;
  };
};

export type Project = {
  id: number;
  year: string;
  client: string;
  type: string;
  tech: string;

  description: string;

  carousel: {
    frameHeight: number;
    mobileFrameHeight: number;
    items: ProjectCarouselItem[];
  };
};

type RawItem = Partial<ProjectCarouselItem> & { type?: string; src?: string };
type RawProject = Partial<Omit<Project, "id" | "carousel">> & {
  carousel?: {
    frameHeight?: number;
    mobileFrameHeight?: number;
    items?: RawItem[];
  };
};

const CLOUDINARY_UPLOAD = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/(image|video)\/upload\/)(.*)$/;

// Adds Cloudinary's quality/format settings to links pasted or uploaded
// without them, so new media is as light as the existing entries.
function withTransform(url: string, transform: string) {
  const m = url.match(CLOUDINARY_UPLOAD);
  if (!m || /(^|\/|,)q_auto/.test(m[3])) return url;
  return `${m[1]}${transform}/${m[3]}`;
}

// Builds a still frame of a Cloudinary video to show before it plays.
function posterFor(url: string) {
  const m = url.match(CLOUDINARY_UPLOAD);
  if (!m || m[2] !== "video") return undefined;
  const rest = m[3].replace(/\.[a-z0-9]+$/i, "");
  return `${m[1]}so_0,f_jpg,q_auto/${rest}.jpg`;
}

function toNumber(value: unknown, fallback: number) {
  const n = typeof value === "string" ? Number(value) : value;
  return typeof n === "number" && Number.isFinite(n) && n > 0 ? n : fallback;
}

function normaliseItem(item: RawItem): ProjectCarouselItem | null {
  if (!item.src) return null;
  const type = item.type === "video" ? "video" : "image";
  const frameWidth =
    type === "video" ? toNumber(item.frameWidth, 650) : toNumber(item.frameWidth, 0) || undefined;
  const imageWidth = frameWidth ? toNumber(item.imageWidth, frameWidth) : undefined;

  return {
    type,
    src: withTransform(item.src, type === "video" ? "fl_progressive,q_auto" : "q_auto,f_auto"),
    alt: item.alt || undefined,
    poster: type === "video" ? item.poster || posterFor(item.src) : undefined,
    frameWidth,
    imageWidth,
    mobile:
      item.mobile && (item.mobile.frameWidth || item.mobile.imageWidth)
        ? {
            frameWidth: item.mobile.frameWidth ? toNumber(item.mobile.frameWidth, 320) : undefined,
            imageWidth: item.mobile.imageWidth ? toNumber(item.mobile.imageWidth, 320) : undefined,
          }
        : undefined,
  };
}

function normaliseProject(p: RawProject, index: number): Project {
  return {
    id: index + 1,
    year: String(p.year ?? ""),
    client: p.client ?? "",
    type: p.type ?? "",
    tech: p.tech ?? "",
    description: p.description ?? "",
    carousel: {
      frameHeight: toNumber(p.carousel?.frameHeight, 385),
      mobileFrameHeight: toNumber(p.carousel?.mobileFrameHeight, 400),
      items: (p.carousel?.items ?? [])
        .map(normaliseItem)
        .filter((i): i is ProjectCarouselItem => i !== null),
    },
  };
}

// Entries appear on the site in the order they are listed in the admin.
export const PROJECT_LIST: Project[] = ((data.projects ?? []) as RawProject[]).map(normaliseProject);

export const PROJECTS: Record<number, Project> = Object.fromEntries(
  PROJECT_LIST.map((p) => [p.id, p]),
);

export const LAST_UPDATED: string | undefined = data.lastUpdated || undefined;
