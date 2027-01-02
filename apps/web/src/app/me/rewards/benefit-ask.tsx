"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { ArrowRight, Check, Send } from "lucide-react";
import { MAX_BRAND_REPLY, type BenefitNeed } from "@product/core";
import { askForBenefit } from "../_components/consumer-reward-reach";
import type { ConsumerReward } from "../_components/consumer-rewards-model";
import styles from "./benefit-ask.module.css";

const NEEDS: Record<BenefitNeed, string> = {
  age_verification_required: "comprueba que sos mayor de edad",
  brand_conditions_review: "confirma las condiciones",
};

/** La persona ya tiene los puntos y falta que alguien de la marca compruebe algo: se lo pide acá mismo, en dos toques. */
export function BenefitAsk({ item, needs, asked }: { item: ConsumerReward; needs: readonly BenefitNeed[]; asked?: "requested" | "contacted" }) {
  const [step, setStep] = useState<"idle" | "writing" | "sent">("idle");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const id = useId();
  const state = asked ?? (step === "sent" ? "requested" : null);

  async function send() {
    setError(""); setStep("sent");
    const result = await askForBenefit(item, note);
    if (!result.ok) { setStep("writing"); setError(result.message); }
  }

  if (state) return (
    <div className={styles.ask} data-sent>
      <p role="status"><Check aria-hidden="true" /><span><b>{state === "contacted" ? `${item.brand} ya está con tu pedido` : `Ya se lo pediste a ${item.brand}`}</b>{state === "contacted" ? "Mirá qué te dijo y cómo seguir." : "Te avisa acá cuando te conteste. No se descontó ningún punto."}</span></p>
      <Link href="/me/orders" prefetch={false}>Ver en qué está<ArrowRight aria-hidden="true" /></Link>
    </div>
  );
  return (
    <div className={styles.ask}>
      <p><span><b>Te alcanza. Falta que la marca lo habilite.</b>{item.brand} {needs.map((need) => NEEDS[need]).join(", ")} y te dice cómo usarlo. Pedirlo no descuenta puntos.</span></p>
      {step === "writing" ? (
        <div className={styles.form}>
          <label htmlFor={id}>¿Querés decirle algo? <small>(opcional)</small></label>
          <input id={id} type="text" value={note} maxLength={MAX_BRAND_REPLY} autoComplete="off" autoFocus placeholder="Ej.: Me gustaría ir el sábado." onChange={(event) => setNote(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void send(); } }} />
          <div><button type="button" data-main onClick={() => void send()}><Send aria-hidden="true" />Enviar pedido</button><button type="button" onClick={() => { setStep("idle"); setError(""); }}>Todavía no</button></div>
        </div>
      ) : <button type="button" data-main onClick={() => setStep("writing")}>Pedírselo a la marca<span className="sr-only">: {item.title}</span></button>}
      <p className={styles.error} role="alert">{error}</p>
    </div>
  );
}
