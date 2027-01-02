import type { SunLocale } from "./sun-locale";

export type TapPhone = "iphone" | "android";
type Copy = {
  question: string; yes: string; no: string;
  phone: string; figure: Record<TapPhone, string>;
  steps: Record<TapPhone, readonly [string, string, string]>;
  helpTitle: string; help: Record<TapPhone, readonly string[]>;
  linkTitle: string; linkBody: string; linkSteps: readonly string[]; report: string;
};

/** Ayuda ante un enlace ya usado. La respuesta cambia según si la persona tiene el producto o sólo le llegó el enlace. */
export const freshTapCopy: Record<SunLocale, Copy> = {
  "es-AR": {
    question: "¿Tenés el producto en la mano?", yes: "Sí, lo tengo", no: "No, me pasaron el enlace",
    phone: "Tu teléfono",
    figure: { iphone: "La parte de arriba del iPhone se apoya sobre la etiqueta", android: "El centro de la parte de atrás del teléfono se apoya sobre la etiqueta" },
    steps: {
      iphone: ["Desbloqueá el iPhone.", "Apoyá la parte de arriba sobre la etiqueta y esperá dos segundos.", "Abrí el aviso que aparece: esa sí es una lectura nueva."],
      android: ["Desbloqueá el teléfono.", "Apoyá el centro de la parte de atrás sobre la etiqueta y esperá dos segundos.", "Abrí el aviso que aparece: esa sí es una lectura nueva."],
    },
    helpTitle: "¿No aparece nada?",
    help: {
      iphone: ["Movelo despacio: la zona que lee está junto a la cámara.", "Sacale la funda si es gruesa o tiene metal.", "Lee solo desde el iPhone XS y XR en adelante."],
      android: ["Revisá en Ajustes que el NFC esté encendido.", "Movelo despacio: en algunos modelos la zona que lee está más arriba.", "Sacale la funda si es gruesa o tiene metal."],
    },
    linkTitle: "Un enlace no prueba que el producto sea original",
    linkBody: "Cualquiera puede copiar y reenviar una dirección. Sólo la etiqueta, tocada en el momento, genera una lectura nueva.",
    linkSteps: ["Antes de comprar, tocá vos la etiqueta con tu teléfono.", "Si comprás a distancia, tocala al recibirlo, antes de abrirlo.", "Si no te dejan tocarla, tomalo como una señal de alerta."],
    report: "Avisar a la marca",
  },
  "pt-BR": {
    question: "Você está com o produto em mãos?", yes: "Sim, estou", no: "Não, me enviaram o link",
    phone: "Seu telefone",
    figure: { iphone: "A parte de cima do iPhone encosta na etiqueta", android: "O centro da parte de trás do telefone encosta na etiqueta" },
    steps: {
      iphone: ["Desbloqueie o iPhone.", "Encoste a parte de cima na etiqueta e espere dois segundos.", "Abra o aviso que aparece: essa é uma leitura nova."],
      android: ["Desbloqueie o telefone.", "Encoste o centro da parte de trás na etiqueta e espere dois segundos.", "Abra o aviso que aparece: essa é uma leitura nova."],
    },
    helpTitle: "Não aparece nada?",
    help: {
      iphone: ["Mova devagar: a área de leitura fica perto da câmera.", "Tire a capa se for grossa ou tiver metal.", "A leitura automática funciona a partir do iPhone XS e XR."],
      android: ["Confira em Configurações se o NFC está ligado.", "Mova devagar: em alguns modelos a área de leitura fica mais acima.", "Tire a capa se for grossa ou tiver metal."],
    },
    linkTitle: "Um link não prova que o produto é original",
    linkBody: "Qualquer pessoa pode copiar e reenviar um endereço. Só a etiqueta, tocada na hora, gera uma leitura nova.",
    linkSteps: ["Antes de comprar, toque você a etiqueta com o seu telefone.", "Se comprar à distância, toque ao receber, antes de abrir.", "Se não deixarem você tocar, considere um sinal de alerta."],
    report: "Avisar a marca",
  },
  en: {
    question: "Do you have the product with you?", yes: "Yes, I have it", no: "No, someone sent me the link",
    phone: "Your phone",
    figure: { iphone: "The top of the iPhone rests on the tag", android: "The middle of the phone's back rests on the tag" },
    steps: {
      iphone: ["Unlock your iPhone.", "Rest the top edge on the tag and wait two seconds.", "Open the notification that appears: that is a new reading."],
      android: ["Unlock your phone.", "Rest the middle of its back on the tag and wait two seconds.", "Open the notification that appears: that is a new reading."],
    },
    helpTitle: "Nothing shows up?",
    help: {
      iphone: ["Move it slowly: the reading area is next to the camera.", "Take the case off if it is thick or has metal.", "Automatic reading works from iPhone XS and XR onwards."],
      android: ["Check in Settings that NFC is turned on.", "Move it slowly: on some models the reading area is higher up.", "Take the case off if it is thick or has metal."],
    },
    linkTitle: "A link does not prove the product is original",
    linkBody: "Anyone can copy and forward an address. Only the tag, tapped right then, creates a new reading.",
    linkSteps: ["Before buying, tap the tag yourself with your own phone.", "If you buy remotely, tap it when it arrives, before opening it.", "If they will not let you tap it, treat that as a warning sign."],
    report: "Tell the brand",
  },
};

export function detectTapPhone(userAgent: string): TapPhone {
  return /iPhone|iPad|iPod/i.test(userAgent) ? "iphone" : "android";
}
