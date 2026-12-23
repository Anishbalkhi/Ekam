import Image from "next/image";
import { HIGHLIGHTS } from "@/content/site";
import styles from "./Business.module.css";

/*
  The details, after Realevate's numbered highlights: short entries stepping
  down the page from side to side, each a small picture, a number in
  brackets, a title and a line, the pictures drifting at their own pace as
  you scroll. The words and pictures come from content/site.ts.
*/
export default function Highlights({ id }: { id: string }) {
  return (
    <section
      id={id}
      className={styles.highlights}
      aria-labelledby={`${id}-title`}
    >
      <h2 id={`${id}-title`} className={styles.highlightsHead}>
        <span className={styles.tag}>({HIGHLIGHTS.tag})</span>
        {HIGHLIGHTS.title}
      </h2>
      <ol className={styles.zig}>
        {HIGHLIGHTS.items.map((it, i) => (
          <li key={it.title} className={styles.zigItem}>
            <div className={styles.zigPic}>
              <Image
                src={it.image}
                alt=""
                fill
                sizes="(max-width: 860px) 60vw, 22vw"
              />
            </div>
            <div className={styles.zigWords}>
              <span className={styles.tag}>
                ({String(i + 1).padStart(2, "0")})
              </span>
              <h3>{it.title}</h3>
              <p>{it.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
