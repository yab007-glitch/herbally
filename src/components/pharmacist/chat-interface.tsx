"use client";

import {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
  useDeferredValue,
  useSyncExternalStore,
} from "react";
import { RotateCcw, ArrowDown, Pill, Sprout } from "lucide-react";
import { ChatEmptyStateV2 } from "./chat-empty-state-v2";
import { ChatMessageList, preloadChatMarkdown } from "./chat-message-list";
import { ChatComposer } from "./chat-composer";
import { Button } from "@/components/ui/button";
import {
  createChatSession,
  addChatMessage,
  deleteChatSession,
  getChatSession,
} from "@/lib/actions/chat-persist";
import { useTranslations, useLocale } from "next-intl";
import { trackEvent } from "@/lib/analytics";
import { isDangerousHerb } from "@/lib/data/dangerous-herb-slugs";
import {
  getGarden,
  subscribeGarden,
  type GardenHerb,
} from "@/lib/garden/local-garden";
import { readSessionStack } from "@/lib/garden/regimen-sync";
import {
  type Message,
  SAVE_DEBOUNCE_MS,
  generateFollowUpKeys,
  looksLikeEmergencyAnswer,
  makeId,
  parseCommand,
  readStoredSessionId,
  writeStoredSessionId,
} from "./chat-helpers";

const emptySubscribe = () => () => {};
const EMPTY_GARDEN: GardenHerb[] = [];
const EMPTY_STRINGS: string[] = [];

let cachedGardenKey = "__init__";
let cachedGardenValue: GardenHerb[] = EMPTY_GARDEN;
function getStableGardenSnapshot(): GardenHerb[] {
  if (typeof window === "undefined") return EMPTY_GARDEN;
  let raw = "";
  try {
    raw = window.localStorage.getItem("herbally-garden") ?? "";
  } catch {
    raw = "";
  }
  if (raw === cachedGardenKey) return cachedGardenValue;
  cachedGardenKey = raw;
  cachedGardenValue = getGarden();
  return cachedGardenValue;
}

let cachedSessionKey = "__init__";
let cachedSessionDrugs: string[] = EMPTY_STRINGS;
function subscribeSessionDrugs(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = (e: StorageEvent) => {
    if (e.key === "herbally-my-stack-v1") cb();
  };
  window.addEventListener("storage", handler);
  return () => window.removeEventListener("storage", handler);
}
function getStableSessionDrugsSnapshot(): string[] {
  if (typeof window === "undefined") return EMPTY_STRINGS;
  let raw = "";
  try {
    raw = window.sessionStorage.getItem("herbally-my-stack-v1") ?? "";
  } catch {
    raw = "";
  }
  if (raw === cachedSessionKey) return cachedSessionDrugs;
  cachedSessionKey = raw;
  cachedSessionDrugs = readSessionStack().drugs;
  return cachedSessionDrugs;
}

export function ChatInterface({
  herbContext,
  autoQuery,
  initialHerbLabel,
  initialHerbDangerous = false,
  initialMedications = EMPTY_STRINGS,
  isAuthenticated = false,
  locale: localeProp = "en",
  sessionId,
}: {
  herbContext?: string | null;
  autoQuery?: string | null;
  initialHerbLabel?: string | null;
  initialHerbDangerous?: boolean;
  initialMedications?: string[];
  isAuthenticated?: boolean;
  locale?: string;
  sessionId?: string | null;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const fr = (locale || localeProp) === "fr";
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const gardenHerbs = useSyncExternalStore(
    subscribeGarden,
    getStableGardenSnapshot,
    () => EMPTY_GARDEN
  );
  const sessionDrugs = useSyncExternalStore(
    subscribeSessionDrugs,
    getStableSessionDrugsSnapshot,
    () => EMPTY_STRINGS
  );
  const [excludedMedKeys, setExcludedMedKeys] = useState<string[]>([]);
  const [includedGardenSlugs, setIncludedGardenSlugs] = useState<string[]>([]);

  const [messages, setMessages] = useState<Message[]>([]);
  const deferredMessages = useDeferredValue(messages);
  const [input, setInput] = useState(autoQuery ?? "");
  const [saveChatOptIn, setSaveChatOptIn] = useState(
    Boolean(isAuthenticated || sessionId)
  );
  const [isLoading, setIsLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [sessionHerbContext, setSessionHerbContext] = useState<string | null>(
    null
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "failed"
  >("idle");
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreError, setRestoreError] = useState(false);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [hasSentMessage, setHasSentMessage] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const messagesRef = useRef<Message[]>([]);
  const persistedIdsRef = useRef<Set<string>>(new Set());
  const sessionIdRef = useRef<string | null>(sessionId ?? null);
  const herbContextRef = useRef<string | null>(null);
  const generationRef = useRef(0);
  const saveChainRef = useRef<Promise<void>>(Promise.resolve());
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedFlashRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveChatOptInRef = useRef(saveChatOptIn);
  const deletingRef = useRef(false);
  const restoringRef = useRef(false);
  const restoreRetryIdRef = useRef<string | null>(null);
  const mountedRef = useRef(true);

  const errorTextRef = useRef(t("pharmacist.error"));
  useEffect(() => {
    errorTextRef.current = t("pharmacist.error");
  }, [t]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    saveChatOptInRef.current = saveChatOptIn;
  }, [saveChatOptIn]);

  const activeHerbContext = herbContext ?? sessionHerbContext;

  const safeGardenHerbs = useMemo(
    () => gardenHerbs.filter((h) => h.slug && !isDangerousHerb(h.slug)),
    [gardenHerbs]
  );

  const allMedications = useMemo(() => {
    const out: string[] = [];
    const seen = new Set<string>();
    for (const med of [...initialMedications, ...sessionDrugs]) {
      const clean = med.trim();
      const k = clean.toLowerCase();
      if (!clean || seen.has(k)) continue;
      seen.add(k);
      out.push(clean);
      if (out.length >= 20) break;
    }
    return out;
  }, [initialMedications, sessionDrugs]);

  const activeMedications = useMemo(
    () =>
      allMedications.filter(
        (m) => !excludedMedKeys.includes(m.trim().toLowerCase())
      ),
    [allMedications, excludedMedKeys]
  );

  const includedGardenHerbs = useMemo(
    () => safeGardenHerbs.filter((h) => includedGardenSlugs.includes(h.slug)),
    [safeGardenHerbs, includedGardenSlugs]
  );

  useEffect(() => {
    herbContextRef.current = activeHerbContext ?? null;
  }, [activeHerbContext]);

  useEffect(() => {
    mountedRef.current = true;
    const preHydrationValue = inputRef.current?.value;
    if (preHydrationValue) {
      setInput((prev) => (prev ? prev : preHydrationValue));
    }
    return () => {
      mountedRef.current = false;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (savedFlashRef.current) clearTimeout(savedFlashRef.current);
    };
  }, []);

  const lastAssistantMessage = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "assistant") return messages[i];
    }
    return null;
  }, [messages]);

  const showFollowUps =
    !isLoading &&
    lastAssistantMessage?.role === "assistant" &&
    messages.length > 1 &&
    !looksLikeEmergencyAnswer(lastAssistantMessage.content);

  const followUpQuestions = useMemo(() => {
    if (!showFollowUps || !lastAssistantMessage) return [];
    return generateFollowUpKeys(activeHerbContext).map((key) => t(key));
  }, [showFollowUps, lastAssistantMessage, activeHerbContext, t]);

  const isEmpty = messages.length === 0 && !isLoading;

  const scrollToBottom = useCallback((smooth = false) => {
    if (!scrollRef.current) return;
    scrollRef.current.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: smooth ? "smooth" : "auto",
    });
  }, []);

  useEffect(() => {
    if (messages.length === 0) return;
    if (!showScrollButton) scrollToBottom();
  }, [messages, streamingContent, showScrollButton, scrollToBottom]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const handleScroll = () => {
      const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
      setShowScrollButton(!atBottom);
    };
    el.addEventListener("scroll", handleScroll, { passive: true });
    return () => el.removeEventListener("scroll", handleScroll);
  }, []);

  const persistMessages = useCallback(async () => {
    if (!saveChatOptInRef.current) return;
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const generation = generationRef.current;

    const run = async () => {
      try {
        const pending = messagesRef.current.filter(
          (m) =>
            !persistedIdsRef.current.has(m.id) &&
            !m.isError &&
            m.content !== errorTextRef.current
        );
        if (pending.length === 0) return;
        if (generationRef.current !== generation) return;

        setSaveStatus("saving");
        let sid = sessionIdRef.current;

        if (!sid) {
          const created = await createChatSession(herbContextRef.current);
          if (generationRef.current !== generation) {
            if (created.ok) await deleteChatSession(created.data.id);
            return;
          }
          if (!created.ok) {
            setSaveStatus("failed");
            return;
          }
          sid = created.data.id;
          sessionIdRef.current = sid;
          writeStoredSessionId(sid);
        }

        for (const message of pending) {
          if (generationRef.current !== generation) return;
          const saved = await addChatMessage(
            sid,
            message.role,
            message.content
          );
          if (!saved.ok) {
            setSaveStatus("failed");
            return;
          }
          persistedIdsRef.current.add(message.id);
        }

        if (generationRef.current !== generation) return;
        setSaveStatus("saved");
        if (savedFlashRef.current) clearTimeout(savedFlashRef.current);
        savedFlashRef.current = setTimeout(() => {
          if (mountedRef.current) {
            setSaveStatus((current) =>
              current === "saved" ? "idle" : current
            );
          }
        }, 2000);
      } catch {
        if (mountedRef.current) setSaveStatus("failed");
      }
    };

    const queued = saveChainRef.current.then(run, run);
    saveChainRef.current = queued.catch(() => {});
    await queued;
  }, []);

  useEffect(() => {
    if (!saveChatOptIn || isRestoring || messages.length === 0) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;
      void persistMessages();
    }, SAVE_DEBOUNCE_MS);
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [saveChatOptIn, messages.length, isRestoring, persistMessages]);

  const handleToggleSaveChat = useCallback(() => {
    const next = !saveChatOptInRef.current;
    saveChatOptInRef.current = next;
    setSaveChatOptIn(next);
    if (!next && saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (next && messagesRef.current.length > 0 && !restoringRef.current) {
      void persistMessages();
    }
  }, [persistMessages]);

  const restoreSession = useCallback(async (id: string) => {
    restoreRetryIdRef.current = id;
    restoringRef.current = true;
    setIsRestoring(true);
    setRestoreError(false);
    const generation = generationRef.current;

    try {
      void preloadChatMarkdown();
      const result = await getChatSession(id);
      if (!mountedRef.current || generationRef.current !== generation) return;

      if (result.ok) {
        const restored: Message[] = result.data.messages
          .filter((m) => m.role !== "system")
          .map((m) => ({
            id: m.id,
            role: m.role as "user" | "assistant",
            content: m.content,
            timestamp: m.createdAt,
          }));
        persistedIdsRef.current = new Set(restored.map((m) => m.id));
        sessionIdRef.current = id;
        saveChatOptInRef.current = true;
        setSaveChatOptIn(true);
        setSessionHerbContext(result.data.herbContext ?? null);
        setMessages(restored);
        setHasSentMessage(restored.length > 0);
        writeStoredSessionId(id);
        restoreRetryIdRef.current = null;
      } else if (result.code === "not_found") {
        writeStoredSessionId(null);
        sessionIdRef.current = null;
        restoreRetryIdRef.current = null;
      } else {
        setRestoreError(true);
      }
    } catch {
      if (mountedRef.current) setRestoreError(true);
    } finally {
      restoringRef.current = false;
      if (mountedRef.current) setIsRestoring(false);
    }
  }, []);

  const restoredOnMount = useRef(false);
  useEffect(() => {
    if (restoredOnMount.current) return;
    restoredOnMount.current = true;
    if (autoQuery) return;
    const stored = sessionId ?? readStoredSessionId();
    if (!stored) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void restoreSession(stored);
  }, [autoQuery, sessionId, restoreSession]);

  // Prefill-only for ?q= / autoQuery: never auto-send user queries to the
  // external AI provider before the visitor sees the privacy notice and submits.
  const focusedAutoQueryRef = useRef<string | null>(null);
  useEffect(() => {
    if (!autoQuery || focusedAutoQueryRef.current === autoQuery) return;
    focusedAutoQueryRef.current = autoQuery;
    inputRef.current?.focus({ preventScroll: true });
  }, [autoQuery]);

  async function sendMessage(
    text?: string,
    opts?: { history?: Message[]; isRetry?: boolean }
  ) {
    const content = (text ?? (input || inputRef.current?.value || "")).trim();
    if (!content || isLoading || isRestoring || deletingRef.current) return;

    const generation = generationRef.current;
    setHasSentMessage(true);

    const isRetry = !!opts?.isRetry;
    const history = opts?.history ?? messages;
    const userMessage: Message | null = isRetry
      ? null
      : {
          id: makeId(),
          role: "user",
          content,
          timestamp: new Date().toISOString(),
        };

    if (userMessage) setMessages((prev) => [...prev, userMessage]);
    setInput("");
    if (inputRef.current) inputRef.current.value = "";
    setIsLoading(true);
    setStreamingContent("");
    setShowScrollButton(false);

    const command = parseCommand(content);
    const overrideContext = command.systemContext;

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const greetingTurn =
        history.length === 0
          ? [
              {
                role: "assistant" as const,
                content: `${t("herbalistPage.greeting.intro")} ${t(
                  "herbalistPage.greeting.question"
                )}`,
              },
            ]
          : [];

      const msgs = [
        ...greetingTurn,
        ...history.filter((m) => m.role !== ("system" as never)),
        ...(userMessage ? [userMessage] : []),
      ];
      const body: Record<string, unknown> = {
        messages: msgs.map((m) => ({ role: m.role, content: m.content })),
        locale: locale || localeProp,
      };
      if (activeMedications.length > 0) {
        body.medications = activeMedications;
      }
      const gardenNote =
        !overrideContext && includedGardenHerbs.length > 0
          ? `Active My Garden herbs (opt-in): ${includedGardenHerbs.map((h) => h.name).join(", ")}.`
          : "";
      const requestContext = [overrideContext || activeHerbContext, gardenNote]
        .filter(Boolean)
        .join("\n\n");
      if (requestContext) {
        body.herbContext = requestContext;
      }

      void preloadChatMarkdown();
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      if (!response.ok) {
        const rawBody = await response.text().catch(() => "");
        let apiError: string | null = null;
        try {
          const parsed = JSON.parse(rawBody) as { error?: unknown };
          if (typeof parsed?.error === "string") apiError = parsed.error;
        } catch {
          // Ignore non-JSON bodies (e.g. proxy/CDN error pages)
        }
        if (generationRef.current !== generation) return;
        const localizedApiError =
          apiError && fr
            ? /too large/i.test(apiError)
              ? "Votre message est trop long pour être traité."
              : t("pharmacist.error")
            : apiError;
        const errContent =
          response.status === 429
            ? t("pharmacist.rateLimited")
            : localizedApiError || t("pharmacist.error");
        setMessages((prev) => [
          ...prev,
          {
            id: makeId(),
            role: "assistant",
            content: errContent,
            isError: true,
            timestamp: new Date().toISOString(),
          },
        ]);
        return;
      }

      let fullContent = "";
      if (response.body && typeof response.body.getReader === "function") {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          fullContent += decoder.decode(value, { stream: true });
          setStreamingContent(fullContent);
          scrollToBottom();
        }
      } else {
        fullContent = await response.text();
        if (fullContent) setStreamingContent(fullContent);
      }

      if (generationRef.current !== generation) return;

      setStreamingContent("");
      setMessages((prev) => [
        ...prev,
        {
          id: makeId(),
          role: "assistant",
          content: fullContent,
          timestamp: new Date().toISOString(),
        },
      ]);

      trackEvent("chat_message_sent", { hasHerbContext: !!activeHerbContext });
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      if (generationRef.current !== generation) return;
      setStreamingContent("");
      setMessages((prev) => [
        ...prev,
        {
          id: makeId(),
          role: "assistant",
          content: t("pharmacist.error"),
          isError: true,
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsLoading(false);
      abortRef.current = null;
    }
  }

  function stopGeneration() {
    abortRef.current?.abort();
    if (streamingContent) {
      setMessages((prev) => [
        ...prev,
        {
          id: makeId(),
          role: "assistant",
          content: streamingContent,
          timestamp: new Date().toISOString(),
        },
      ]);
      setStreamingContent("");
    }
    setIsLoading(false);
  }

  const retryFailed = useCallback(() => {
    const lastUser = [...messages].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    const sliced = messages.slice(0, -1);
    setMessages(sliced);
    sendMessage(lastUser.content, { history: sliced, isRetry: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  async function copyToClipboard(text: string, id: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Fallback
    }
  }

  async function clearChat() {
    if (deletingRef.current || isRestoring) return;
    deletingRef.current = true;
    setIsDeleting(true);
    setDeleteError(false);
    generationRef.current += 1;
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    abortRef.current?.abort();
    setStreamingContent("");
    setIsLoading(false);

    try {
      await saveChainRef.current;
      const sid = sessionIdRef.current;
      if (sid) {
        const result = await deleteChatSession(sid);
        if (!result.ok) {
          setDeleteError(true);
          return;
        }
      }

      persistedIdsRef.current.clear();
      sessionIdRef.current = null;
      setMessages([]);
      setStreamingContent("");
      setHasSentMessage(false);
      setSessionHerbContext(null);
      setSaveStatus("idle");
      if (sid && readStoredSessionId() === sid) writeStoredSessionId(null);
    } catch {
      setDeleteError(true);
    } finally {
      deletingRef.current = false;
      setIsDeleting(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    sendMessage();
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 120) + "px";
  }, [input]);

  useEffect(() => {
    const isFinePointer =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(pointer: fine)").matches;
    if (
      isFinePointer &&
      isEmpty &&
      inputRef.current &&
      !autoQuery &&
      !isRestoring
    ) {
      inputRef.current.focus({ preventScroll: true });
    }
  }, [isEmpty, autoQuery, isRestoring]);

  const showContextBar =
    Boolean(initialHerbLabel) ||
    allMedications.length > 0 ||
    safeGardenHerbs.length > 0;

  return (
    <div
      data-chat-ready={isHydrated ? "true" : "false"}
      className={
        isEmpty
          ? "glass-panel-hero relative flex min-h-[25rem] flex-col overflow-hidden rounded-2xl sm:min-h-[27rem]"
          : "glass-panel-hero relative flex min-h-[60dvh] max-h-[calc(100dvh-7rem)] flex-col overflow-hidden rounded-2xl sm:h-[calc(100dvh-10rem)]"
      }
    >
      {showContextBar && (
        <div
          aria-label={fr ? "Contexte clinique actif" : "Active regimen context"}
          className="shrink-0 flex flex-wrap items-center gap-1.5 border-b border-[var(--glass-border)] bg-[var(--glass-bg)]/80 px-4 py-2 text-xs"
        >
          {initialHerbLabel && (
            <span
              className={
                initialHerbDangerous
                  ? "inline-flex items-center gap-1 rounded-full border border-destructive/40 bg-destructive/10 px-2.5 py-1 font-semibold text-destructive"
                  : "glass-pill inline-flex items-center gap-1 rounded-full border-primary/35 px-2.5 py-1 font-medium text-foreground"
              }
            >
              <span>
                {initialHerbDangerous
                  ? fr
                    ? `Quarantaine : ${initialHerbLabel}`
                    : `Quarantined: ${initialHerbLabel}`
                  : `${t("herbalistPage.askingAbout")} ${initialHerbLabel}`}
              </span>
            </span>
          )}
          {allMedications.map((med) => {
            const key = med.trim().toLowerCase();
            const isActive = !excludedMedKeys.includes(key);
            return (
              <button
                key={`ctx-med-${key}`}
                type="button"
                aria-pressed={isActive}
                onClick={() =>
                  setExcludedMedKeys((prev) =>
                    prev.includes(key)
                      ? prev.filter((k) => k !== key)
                      : [...prev, key]
                  )
                }
                className={
                  isActive
                    ? "inline-flex min-h-11 sm:min-h-8 items-center gap-1 rounded-full border border-primary/40 bg-primary/12 px-2.5 py-1 font-medium text-primary transition-colors"
                    : "glass-pill inline-flex min-h-11 sm:min-h-8 items-center gap-1 rounded-full px-2.5 py-1 text-muted-foreground opacity-70 transition-colors hover:opacity-100"
                }
              >
                <Pill className="size-3 shrink-0" aria-hidden="true" />
                <span>{med}</span>
              </button>
            );
          })}
          {safeGardenHerbs.slice(0, 8).map((h) => {
            const isIncluded = includedGardenSlugs.includes(h.slug);
            return (
              <button
                key={`ctx-garden-${h.slug}`}
                type="button"
                aria-pressed={isIncluded}
                onClick={() =>
                  setIncludedGardenSlugs((prev) =>
                    prev.includes(h.slug)
                      ? prev.filter((s) => s !== h.slug)
                      : [...prev, h.slug]
                  )
                }
                className={
                  isIncluded
                    ? "inline-flex min-h-11 sm:min-h-8 items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/12 px-2.5 py-1 font-medium text-emerald-800 dark:text-emerald-200 transition-colors"
                    : "glass-pill inline-flex min-h-11 sm:min-h-8 items-center gap-1 rounded-full px-2.5 py-1 text-muted-foreground transition-colors hover:text-foreground"
                }
              >
                <Sprout className="size-3 shrink-0" aria-hidden="true" />
                <span>
                  {isIncluded
                    ? h.name
                    : fr
                      ? `+ Jardin : ${h.name}`
                      : `+ Garden: ${h.name}`}
                </span>
              </button>
            );
          })}
        </div>
      )}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto scrollbar-hide"
        role="log"
        aria-label={t("common.chatMessagesLabel")}
      >
        {isRestoring ? (
          <div className="flex h-full items-center justify-center p-6">
            <p role="status" className="text-sm text-muted-foreground">
              {t("common.loadingConversation")}
            </p>
          </div>
        ) : restoreError && messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <p role="alert" className="text-sm text-muted-foreground">
              {t("common.restoreFailed")}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const id = restoreRetryIdRef.current;
                if (id) void restoreSession(id);
              }}
            >
              <RotateCcw className="size-3" aria-hidden="true" />
              {t("common.retry")}
            </Button>
          </div>
        ) : isEmpty ? (
          <div className="mx-auto w-full max-w-2xl px-2 py-4">
            <ChatEmptyStateV2 onSendMessage={sendMessage} />
          </div>
        ) : (
          <ChatMessageList
            messages={deferredMessages}
            isLoading={isLoading}
            streamingContent={streamingContent}
            copiedId={copiedId}
            followUpQuestions={followUpQuestions}
            showFollowUps={showFollowUps}
            onRetryFailed={retryFailed}
            onCopy={copyToClipboard}
            onFollowUp={(q) => sendMessage(q)}
          />
        )}
      </div>

      {showScrollButton && (
        <button
          type="button"
          onClick={() => {
            scrollToBottom(true);
            setShowScrollButton(false);
          }}
          className="glass-pill absolute bottom-24 left-1/2 -translate-x-1/2 z-10 flex min-h-11 items-center gap-1 rounded-full px-3.5 py-2 text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowDown className="size-3" aria-hidden="true" />
          {t("common.newMessages")}
        </button>
      )}

      <ChatComposer
        input={input}
        inputRef={inputRef}
        isLoading={isLoading}
        isRestoring={isRestoring}
        isDeleting={isDeleting}
        hasSentMessage={hasSentMessage}
        messageCount={messages.length}
        saveStatus={saveStatus}
        deleteError={deleteError}
        isAuthenticated={isAuthenticated}
        saveChatOptIn={saveChatOptIn}
        onToggleSaveChat={handleToggleSaveChat}
        onInputChange={setInput}
        onKeyDown={handleKeyDown}
        onSubmit={handleSubmit}
        onStop={stopGeneration}
        onClear={() => void clearChat()}
        onRetrySave={() => void persistMessages()}
      />
    </div>
  );
}
