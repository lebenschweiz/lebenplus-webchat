"use client";

import { TOPIC_BANNERS, type TopicBannerId } from "@/lib/flow/topic-banners";
import { useLang } from "./LangProvider";

const shapes = {
  tools: "M4 7h16M4 12h16M4 17h16M8 4v6M16 9v6M10 14v6",
  jobs: "M3 7h18v14H3zM9 7V4h6v3M3 12h18M10 12v2h4v-2",
  ai: "M12 2.5c.8 5.3 3.7 8.3 9 9.5-5.3 1.2-8.2 4.2-9 9.5-.8-5.3-3.7-8.3-9-9.5 5.3-1.2 8.2-4.2 9-9.5zM20 2v4M18 4h4",
  home: "m3 11 9-8 9 8M5 10v11h14V10M10 21v-6h4v6",
  guide: "M5 3h10l4 4v14H5zM14 3v5h5M8 12h8M8 16h8",
  move: "M2 17V5h13v12H2m13-8h4l3 4v4h-7M6 17a2 2 0 1 0 0 4 2 2 0 1 0 0-4m12 0a2 2 0 1 0 0 4 2 2 0 1 0 0-4",
  people: "M9 11a4 4 0 1 0 0-8 4 4 0 1 0 0 8M2 21v-3a7 7 0 0 1 14 0v3M16 4a4 4 0 0 1 0 7M19 14a5 5 0 0 1 3 5v2",
  shield: "M12 2 21 6v6c0 4-4 8-9 10-5-2-9-6-9-10V6l9-4M8 12l3 3 5-6",
  mic: "M9 4a3 3 0 0 1 6 0v8a3 3 0 0 1-6 0V4M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8",
  chat: "M3 4h18v13H10l-6 4v-4H3zM7 9h10M7 13h7",
  phone: "M4 4h5l2 5-3 2c1 3 3 5 6 6l2-3 5 2v4c-9 3-20-8-17-16z",
  map: "M3 18c4-7 13-7 18-13M15 5h6v6M4 18a2 2 0 1 0 0 4 2 2 0 1 0 0-4",
};

/** Compact, accessible photo heading: the text is real localized HTML, not
 * baked into the image. Local thumbnails avoid a third-party request. */
export default function TopicBanner({ id, heading = false }: { id: TopicBannerId; heading?: boolean }) {
  const lang = useLang();
  const { icon, photo, copy } = TOPIC_BANNERS[id];
  const [title, subtitle] = copy[lang];
  const Title = heading ? "h2" : "span";
  return (
    <div className="lp-topic-banner" data-topic-banner={id}>
      {/* The decorative photograph is redundant with the readable label. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo} alt="" loading="lazy" decoding="async" className="lp-topic-photo" />
      <div className="lp-topic-shade" aria-hidden="true" />
      <div className="lp-topic-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={shapes[icon]} /></svg>
      </div>
      <div className="lp-topic-copy">
        <Title className="lp-topic-title">{title}</Title>
        <span className="lp-topic-subtitle">{subtitle}</span>
      </div>
    </div>
  );
}
