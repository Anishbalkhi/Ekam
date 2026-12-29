"use client";

import Image from "next/image";
import { Fragment, useRef } from "react";
import { BRAND, SIGNATURE } from "@/content/site";
import { useScrub } from "@/lib/useScrub";
import styles from "./Business.module.css";

/*
  The tagline, after Realevate's "Rare Gems": its words, very large, run past without end
  behind a small square photograph held in the middle of the screen; scrolling pushes them
  further. Then the photograph opens until it fills the screen, its corners squaring, and the
  page carries on into the values. The words and photo come from content/site.ts.
*/
const RUN = [...SIGNATURE.words, ...SIGNATURE.words];

export default function Signature({ id }: { id: string }) {
  const box = useRef<HTMLElement>(null);
  useScrub(box);
  return (
    <section ref={box} id={id} className={styles.signature} aria-label={BRAND.tagline}>
      <div className={styles.stick}>
        <div className={styles.sigTrack} aria-hidden="true">
          <div className={styles.sigRun}>
            {[0, 1].map((half) => (
              <Fragment key={half}>
                {RUN.map((w, i) => (
                  <span key={`${half}-${i}`} className={i % 2 ? styles.sigGold : undefined}>
                    {w}
                    <i />
                  </span>
                ))}
              </Fragment>
            ))}
          </div>
        </div>
        <p className={styles.hide}>{BRAND.tagline}</p>
        <div className={styles.sigPic}>
          <Image src={SIGNATURE.image} alt={SIGNATURE.alt} fill sizes="100vw" loading="eager" />
        </div>
      </div>
    </section>
  );
}
