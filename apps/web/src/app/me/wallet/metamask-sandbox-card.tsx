"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Info,
  KeyRound,
  Network,
  Shield,
  Wallet,
} from "lucide-react";
import styles from "./external-wallet.module.css";

type EthereumProvider = {
  isMetaMask?: boolean;
  isPhantom?: boolean;
  isCoinbaseWallet?: boolean;
  isRabby?: boolean;
  isOKXWallet?: boolean;
  providers?: EthereumProvider[];
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown> | unknown;
  on?: (event: "accountsChanged" | "chainChanged", handler: (...args: unknown[]) => void) => void;
  removeListener?: (event: "accountsChanged" | "chainChanged", handler: (...args: unknown[]) => void) => void;
};

declare global {
  interface Window {
    ethereum?: EthereumProvider;
    phantom?: { ethereum?: EthereumProvider };
  }
}

type WalletChallengePayload = {
  ok?: boolean;
  error?: string;
  challenge?: { id?: string; message?: string; address?: string; expiresAt?: string };
};

type WalletConnectPayload = {
  ok?: boolean;
  error?: string;
  wallet?: {
    address?: string | null;
    addressMasked?: string | null;
    controlVerified?: boolean;
    verificationMethod?: string | null;
  };
};

const POLYGON_AMOY = {
  chainId: "0x13882",
  chainName: "Polygon Amoy",
  nativeCurrency: { name: "POL", symbol: "POL", decimals: 18 },
  rpcUrls: ["https://rpc-amoy.polygon.technology"],
  blockExplorerUrls: ["https://amoy.polygonscan.com"],
};

function shortAddress(address: string) {
  if (!address) return "";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

function walletErrorMessage(error: unknown, fallback: string) {
  const code = typeof error === "object" && error && "code" in error ? Number((error as { code?: unknown }).code) : 0;
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "object" && error && "message" in error
        ? String((error as { message?: unknown }).message || "")
        : "";

  const normalized = message.toLowerCase();
  if (normalized.includes("already processing") || normalized.includes("request already pending") || normalized.includes("already pending")) {
    return "Tu billetera ya tiene una solicitud pendiente. Abrila, confirmá o cancelá y volvé a intentar.";
  }
  if (normalized.includes("failed to connect to metamask")) {
    return "No pudimos abrir MetaMask. Desbloqueá la extensión o abrí esta pantalla desde MetaMask Mobile.";
  }
  if (code === 4001 || normalized.includes("user rejected")) {
    return "Conexión cancelada por el usuario.";
  }
  return message || fallback;
}

function walletApiErrorMessage(code: string | undefined, fallback: string) {
  const messages: Record<string, string> = {
    invalid_chain_id: "La billetera no informó una red válida.",
    invalid_wallet_address: "La cuenta seleccionada no tiene una dirección EVM válida.",
    wallet_challenge_rate_limited: "Se hicieron demasiados intentos. Esperá unos minutos y probá de nuevo.",
    wallet_challenge_expired: "La solicitud de firma venció. Generá una nueva para continuar.",
    wallet_challenge_already_used: "Esta solicitud ya fue utilizada. Generá una firma nueva.",
    wallet_challenge_locked: "La solicitud se bloqueó por varios intentos fallidos. Generá una nueva.",
    wallet_signature_does_not_match: "La firma no corresponde a la cuenta seleccionada.",
    wallet_already_linked_to_another_account: "Esta billetera ya está vinculada a otra cuenta.",
  };
  return code ? messages[code] || fallback : fallback;
}

async function requestWallet(provider: EthereumProvider, args: { method: string; params?: unknown[] }) {
  return Promise.resolve(provider.request(args));
}

function getInjectedProviders() {
  if (typeof window === "undefined") return [] as EthereumProvider[];
  const roots = [window.phantom?.ethereum, window.ethereum].filter(Boolean) as EthereumProvider[];
  const providers = roots.flatMap((root) => Array.isArray(root.providers) && root.providers.length ? [...root.providers, root] : [root]);
  return providers.filter((provider, index, list) => list.findIndex((item) => item === provider) === index);
}

function findMetaMaskProvider() {
  return getInjectedProviders().find((provider) => provider.isMetaMask) || null;
}

function findWalletProvider() {
  return findMetaMaskProvider() || getInjectedProviders().find((provider) => typeof provider.request === "function") || null;
}

function walletProviderName(provider: EthereumProvider | null) {
  if (!provider) return "Ninguna";
  if (provider.isPhantom) return "Phantom";
  if (provider.isMetaMask) return "MetaMask";
  if (provider.isCoinbaseWallet) return "Coinbase";
  if (provider.isRabby) return "Rabby";
  if (provider.isOKXWallet) return "OKX";
  return "Otra billetera";
}

function walletProviderCode(provider: EthereumProvider) {
  if (provider.isPhantom) return "phantom";
  if (provider.isMetaMask) return "metamask";
  if (provider.isCoinbaseWallet) return "coinbase";
  if (provider.isRabby) return "rabby";
  if (provider.isOKXWallet) return "okx";
  return "wallet_evm";
}

function personalSignHex(message: string) {
  return `0x${Array.from(new TextEncoder().encode(message), (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

function isMobileRuntime() {
  if (typeof navigator === "undefined") return false;
  return /android|iphone|ipad|ipod/i.test(navigator.userAgent);
}

function openMetaMaskMobile() {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  url.searchParams.set("connect", "metamask");
  window.location.assign(`https://metamask.app.link/dapp/${url.host}${url.pathname}${url.search}${url.hash}`);
}

export function MetamaskSandboxCard({
  initialWallet,
  autoConnect = false,
}: {
  initialWallet?: {
    address?: string | null;
    chainId?: string | null;
    network?: string | null;
    verifiedAt?: string | null;
    controlVerified?: boolean;
    verificationMethod?: string | null;
  } | null;
  autoConnect?: boolean;
}) {
  const [address, setAddress] = useState(initialWallet?.address || "");
  const [verifiedAddress, setVerifiedAddress] = useState(initialWallet?.controlVerified ? initialWallet.address || "" : "");
  const [chainId, setChainId] = useState(initialWallet?.chainId || "");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState(
    initialWallet?.address && initialWallet.controlVerified
      ? "Listo: esta billetera es tuya y puede recibir registros digitales."
      : initialWallet?.address
        ? "La billetera guardada necesita una firma nueva para confirmar que es tuya."
      : "Es opcional. Tus productos, puntos y beneficios funcionan igual sin esto."
  );
  const [hasWalletProvider, setHasWalletProvider] = useState(false);
  const [walletProviderLabel, setWalletProviderLabel] = useState("Ninguna");
  const [autoConnectAttempted, setAutoConnectAttempted] = useState(false);

  const isAmoy = chainId.toLowerCase() === POLYGON_AMOY.chainId.toLowerCase();
  const isSandbox = address.toLowerCase() === "0xa11ce00000000000000000000000000000000424";
  const isControlVerified = Boolean(address && verifiedAddress && address.toLowerCase() === verifiedAddress.toLowerCase() && !isSandbox);
  const networkLabel = useMemo(() => {
    if (!chainId) return "Sin red";
    if (isAmoy) return "Polygon Amoy";
    return `Red ${chainId}`;
  }, [chainId, isAmoy]);

  useEffect(() => {
    let cleanup: (() => void) | undefined;

    const detect = () => {
      const provider = findWalletProvider();
      setHasWalletProvider(Boolean(provider));
      setWalletProviderLabel(walletProviderName(provider));
      if (!provider || cleanup) return;

      const onAccountsChanged = (...args: unknown[]) => {
        const accounts = Array.isArray(args[0]) ? args[0] : [];
        const nextAddress = typeof accounts[0] === "string" ? accounts[0] : "";
        setAddress(nextAddress);
        setVerifiedAddress("");
        setMessage(nextAddress ? "La cuenta cambió. Firmá de nuevo para confirmar que esta billetera es tuya." : "La billetera se desconectó del navegador.");
      };
      const onChainChanged = (...args: unknown[]) => {
        setChainId(typeof args[0] === "string" ? args[0] : "");
        setVerifiedAddress("");
        setMessage("La red cambió. Volvé a firmar para usar esta billetera acá.");
      };

      provider.on?.("accountsChanged", onAccountsChanged);
      provider.on?.("chainChanged", onChainChanged);
      void requestWallet(provider, { method: "eth_chainId" })
        .then((nextChain) => setChainId(typeof nextChain === "string" ? nextChain : ""))
        .catch(() => undefined);

      cleanup = () => {
        provider.removeListener?.("accountsChanged", onAccountsChanged);
        provider.removeListener?.("chainChanged", onChainChanged);
      };
    };

    detect();
    const retry = window.setTimeout(detect, 800);
    window.addEventListener("ethereum#initialized", detect, { once: true });

    return () => {
      window.clearTimeout(retry);
      window.removeEventListener("ethereum#initialized", detect);
      cleanup?.();
    };
  }, []);

  const verifyWalletControl = useCallback(async () => {
    const provider = findWalletProvider();
    setHasWalletProvider(Boolean(provider));
    setWalletProviderLabel(walletProviderName(provider));
    if (!provider) {
      setMessage(
        isMobileRuntime()
          ? "En el celular, abrí esta pantalla desde el navegador de Phantom o MetaMask para firmar."
          : "No encontramos una billetera en este navegador. Instalá o desbloqueá Phantom, MetaMask, Rabby, Coinbase u OKX."
      );
      return;
    }
    setPending(true);
    setVerifiedAddress("");
    try {
      const accounts = await requestWallet(provider, { method: "eth_requestAccounts" });
      const nextAddress = Array.isArray(accounts) && typeof accounts[0] === "string" ? accounts[0] : "";
      const nextChain = await requestWallet(provider, { method: "eth_chainId" });
      const normalizedChain = typeof nextChain === "string" ? nextChain : "";
      setAddress(nextAddress);
      setChainId(normalizedChain);
      if (!nextAddress) throw new Error("La billetera no devolvió una cuenta autorizada.");

      setMessage("Preparando una prueba de control sin gas ni transacción...");
      const challengeResponse = await fetch("/api/consumer/wallet/challenge", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ address: nextAddress, chainId: normalizedChain, provider: walletProviderCode(provider) }),
      });
      const challengePayload = (await challengeResponse.json().catch(() => null)) as WalletChallengePayload | null;
      if (challengeResponse.status === 401) {
        setMessage("Iniciá sesión en tu cuenta para vincular una billetera real. El modo presentación nunca guarda direcciones.");
        return;
      }
      const challengeId = challengePayload?.challenge?.id;
      const challengeMessage = challengePayload?.challenge?.message;
      if (!challengeResponse.ok || !challengePayload?.ok || !challengeId || !challengeMessage) {
        throw new Error(walletApiErrorMessage(challengePayload?.error, "No se pudo crear la solicitud de firma."));
      }

      setMessage("Revisá y firmá el mensaje en tu billetera. Es gratis y no mueve fondos.");
      const signature = await requestWallet(provider, {
        method: "personal_sign",
        params: [personalSignHex(challengeMessage), nextAddress],
      });
      if (typeof signature !== "string") throw new Error("La wallet no devolvió una firma válida.");

      const connectResponse = await fetch("/api/consumer/wallet/connect", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ challengeId, signature }),
      });
      const connectPayload = (await connectResponse.json().catch(() => null)) as WalletConnectPayload | null;
      if (!connectResponse.ok || !connectPayload?.ok || !connectPayload.wallet?.controlVerified) {
        throw new Error(walletApiErrorMessage(connectPayload?.error, "La firma no pudo verificarse."));
      }

      const confirmedAddress = connectPayload.wallet.address || nextAddress;
      setAddress(confirmedAddress);
      setVerifiedAddress(confirmedAddress);
      setMessage(`Control verificado para ${connectPayload.wallet.addressMasked || shortAddress(confirmedAddress)}. Ya puede recibir registros digitales.`);
    } catch (error) {
      setVerifiedAddress("");
      setMessage(walletErrorMessage(error, "No se pudo confirmar que la billetera es tuya."));
    } finally {
      setPending(false);
    }
  }, []);

  async function addAmoy() {
    const provider = findWalletProvider();
    if (!provider) {
      setMessage("No hay una billetera compatible en este navegador.");
      return;
    }
    setPending(true);
    try {
      try {
        await requestWallet(provider, { method: "wallet_switchEthereumChain", params: [{ chainId: POLYGON_AMOY.chainId }] });
      } catch (switchError) {
        const code = typeof switchError === "object" && switchError && "code" in switchError ? Number((switchError as { code?: unknown }).code) : 0;
        if (code !== 4902) throw switchError;
        await requestWallet(provider, { method: "wallet_addEthereumChain", params: [POLYGON_AMOY] });
      }
      const nextChain = await requestWallet(provider, { method: "eth_chainId" });
      const normalizedChain = typeof nextChain === "string" ? nextChain : POLYGON_AMOY.chainId;
      setChainId(normalizedChain);
      setVerifiedAddress("");
      setMessage(address
        ? "Polygon Amoy quedó lista. Firmá de nuevo para verificar el control en esta red."
        : "Polygon Amoy quedó lista. Conectá y firmá para vincular una cuenta.");
    } catch (error) {
      setMessage(walletErrorMessage(error, "No se pudo cambiar a Polygon Amoy."));
    } finally {
      setPending(false);
    }
  }

  function continueSandbox() {
    const sandboxAddress = "0xa11ce00000000000000000000000000000000424";
    setAddress(sandboxAddress);
    setChainId(POLYGON_AMOY.chainId);
    setVerifiedAddress("");
    setMessage("Billetera de prueba activa. Esta dirección no se guarda, no prueba control y no puede recibir registros digitales.");
  }

  useEffect(() => {
    if (!autoConnect || autoConnectAttempted || pending || isControlVerified) return;
    setAutoConnectAttempted(true);
    void verifyWalletControl();
  }, [autoConnect, autoConnectAttempted, isControlVerified, pending, verifyWalletControl]);

  return (
    <section aria-labelledby="external-wallet-title" className={`consumer-wallet-control ${styles.card} overflow-hidden rounded-3xl border border-cyan-300/20 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.16),transparent_34%),linear-gradient(135deg,rgba(2,6,23,0.98),rgba(15,23,42,0.92))] p-4 sm:p-6`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h3 id="external-wallet-title" className="flex items-center gap-2 text-lg font-extrabold text-white">
          <Shield className="h-5 w-5 text-cyan-200" aria-hidden="true" />
          Tu billetera externa
        </h3>
        <span className={`rounded-full border px-3 py-1 text-xs font-bold ${
          isControlVerified
            ? "border-emerald-300/30 bg-emerald-400/10 text-emerald-200"
            : address
              ? "border-amber-300/30 bg-amber-400/10 text-amber-100"
              : "border-white/10 bg-slate-950/60 text-slate-300"
        }`}>
          {isControlVerified ? "Control verificado" : isSandbox ? "Solo presentación" : address ? "Firma pendiente" : "Sin conectar"}
        </span>
      </div>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
        Sirve si querés que un registro digital quede a tu nombre o pasarlo a otra persona. Firmar es gratis y no mueve fondos. La firma no prueba el objeto físico.
      </p>

      <dl className={styles.facts}>
        <div className="border border-white/10 bg-slate-950/55"><Wallet className="text-cyan-200" aria-hidden="true" /><dt className="text-slate-400">Billetera</dt><dd className="text-white">{address ? shortAddress(address) : "Ninguna"}</dd></div>
        <div className="border border-white/10 bg-slate-950/55"><Network className="text-violet-200" aria-hidden="true" /><dt className="text-slate-400">Red</dt><dd className="text-white">{networkLabel}</dd></div>
        <div className="border border-white/10 bg-slate-950/55"><Activity className="text-emerald-200" aria-hidden="true" /><dt className="text-slate-400">Aplicación</dt><dd className="text-white">{walletProviderLabel}</dd></div>
      </dl>

      <button
        type="button"
        disabled={pending}
        aria-busy={pending}
        aria-describedby="external-wallet-status"
        onClick={() => void verifyWalletControl()}
        className={styles.main}
      >
        {isControlVerified ? <CheckCircle2 aria-hidden="true" /> : <Wallet aria-hidden="true" />}
        <span><strong>{pending ? "Esperando tu firma…" : isControlVerified ? "Billetera verificada" : "Conectar y firmar"}</strong>
          <small>{hasWalletProvider ? `${walletProviderLabel} detectada en este navegador.` : "Phantom, MetaMask, Rabby, Coinbase u OKX."}</small></span>
        <ArrowRight className={styles.arrow} aria-hidden="true" />
      </button>

      <p id="external-wallet-status" role="status" aria-live="polite" className="mt-3 rounded-2xl border border-white/10 bg-slate-950/65 px-4 py-3 text-sm leading-6 text-slate-300">
        {message}
      </p>

      <div className={styles.others}>
        <button type="button" onClick={openMetaMaskMobile} className="border border-cyan-300/20 text-white">
          <ExternalLink className="text-cyan-100" aria-hidden="true" />
          <span><strong>Abrir en MetaMask</strong><small className="text-slate-300">En el celular la firma se hace desde su app.</small></span>
        </button>
        <Link href="/web3/sign-in?next=/me/wallet" prefetch={false} className="border border-cyan-300/20 text-white">
          <KeyRound className="text-cyan-100" aria-hidden="true" />
          <span><strong>Entrar con una billetera</strong><small className="text-slate-300">Iniciar sesión con MetaMask, Coinbase u OKX.</small></span>
        </Link>
      </div>

      <details className={styles.trial}>
        <summary className="text-cyan-100">Para pruebas y presentaciones</summary>
        <div className={styles.others}>
          <button type="button" disabled={pending || !hasWalletProvider || Boolean(address && isSandbox)} onClick={() => void addAmoy()} className="border border-white/10 text-white">
            {isAmoy ? <CheckCircle2 className="text-emerald-200" aria-hidden="true" /> : <Network className="text-violet-200" aria-hidden="true" />}
            <span><strong>{isAmoy ? "Red de prueba en uso" : "Usar la red de prueba"}</strong><small className="text-slate-300">Polygon Amoy: sus registros son de ensayo.</small></span>
          </button>
          <button type="button" onClick={continueSandbox} className="border border-white/10 text-white">
            <Info className="text-emerald-200" aria-hidden="true" />
            <span><strong>Activar billetera de prueba</strong><small className="text-slate-300">Muestra el recorrido sin instalar nada. No se guarda y no puede recibir registros.</small></span>
          </button>
        </div>
      </details>
    </section>
  );
}
