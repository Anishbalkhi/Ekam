import Image from "next/image";
import styles from "./SiteFoot.module.css";

/*
  The end of the page. "Book a visit" in section 1 lands here.

  Ekam's contact details are not known yet. The line under "Book a visit" is a
  placeholder: replace it with the real phone number, email and office address.
*/
export default function SiteFoot() {
  return (
    <footer className={styles.foot} id="contact">
      <Image className={styles.mark} src="/brand/ekam-emblem-lg.png" alt="" width={900} height={464} sizes="220px" />
      <p className={styles.name}>
        <b>EKAM</b>
        <i>Signature Developments LLP</i>
      </p>

      <h2>Book a visit</h2>
      <p className={styles.note}>Phone, email and office address will be added here.</p>

      <div className={styles.end}>
        <p>© Ekam Signature Developments LLP</p>
        <a href="#top">Back to the top</a>
      </div>
    </footer>
  );
}
