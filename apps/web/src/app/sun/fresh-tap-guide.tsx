"use client";

import { useEffect, useState } from "react";
import { ChevronDown, Hand, Link2, MessageCircle } from "lucide-react";
import { detectTapPhone, freshTapCopy, type TapPhone } from "./fresh-tap-copy";
import { useSunLocale } from "./sun-locale-provider";
import styles from "./fresh-tap-guide.module.css";

/** Una pregunta y la ayuda que corresponde: cómo tocar de nuevo, o qué vale (y qué no) un enlace que mandó otra persona. */
export function FreshTapGuide({ reportHref }: { reportHref?: string }) {
  const { locale } = useSunLocale();
  const copy = freshTapCopy[locale];
  const [answer, setAnswer] = useState<"yes" | "no" | null>(null);
  const [phone, setPhone] = useState<TapPhone>("android");
  useEffect(() => setPhone(detectTapPhone(navigator.userAgent)), []);

  return (
    <div className={styles.guide} data-testid="fresh-tap-guide">
      <h3 id="fresh-tap-question">{copy.question}</h3>
      <div className={styles.choices} role="group" aria-labelledby="fresh-tap-question">
        <button type="button" aria-pressed={answer === "yes"} onClick={() => setAnswer("yes")}><Hand aria-hidden="true" />{copy.yes}</button>
        <button type="button" aria-pressed={answer === "no"} onClick={() => setAnswer("no")}><Link2 aria-hidden="true" />{copy.no}</button>
      </div>

      <div aria-live="polite">
        {answer === "yes" ? (
          <div className={styles.answer} key="yes">
            <div className={styles.phones} role="group" aria-label={copy.phone}>
              {(["iphone", "android"] as const).map((kind) => <button key={kind} type="button" aria-pressed={phone === kind} onClick={() => setPhone(kind)}>{kind === "iphone" ? "iPhone" : "Android"}</button>)}
            </div>
            <div className={styles.how}>
              <svg viewBox="0 0 220 190" role="img" aria-label={copy.figure[phone]} data-phone={phone}>
                <rect className={styles.label} x="58" y="26" width="104" height="104" rx="18" />
                <g className={styles.waves}><circle cx="110" cy="78" r="20" /><circle cx="110" cy="78" r="33" /><circle cx="110" cy="78" r="46" /></g>
                <circle className={styles.tag} cx="110" cy="78" r="11" />
                <g className={styles.phone}>
                  <rect x="76" y="0" width="68" height="128" rx="14" />
                  <rect className={styles.camera} x="83" y="8" width="24" height="24" rx="8" />
                  <circle className={styles.zone} cx="110" cy={phone === "iphone" ? 14 : 62} r="13" />
                </g>
              </svg>
              <ol>{copy.steps[phone].map((step) => <li key={step}>{step}</li>)}</ol>
            </div>
            <details className={styles.help}><summary>{copy.helpTitle}<ChevronDown aria-hidden="true" /></summary><ul>{copy.help[phone].map((line) => <li key={line}>{line}</li>)}</ul></details>
          </div>
        ) : answer === "no" ? (
          <div className={styles.answer} key="no">
            <h4>{copy.linkTitle}</h4>
            <p>{copy.linkBody}</p>
            <ul className={styles.checks}>{copy.linkSteps.map((line) => <li key={line}>{line}</li>)}</ul>
            {reportHref ? <a href={reportHref} className={styles.report}><MessageCircle aria-hidden="true" />{copy.report}</a> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
