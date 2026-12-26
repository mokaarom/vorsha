'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShaderGradientCanvas, ShaderGradient } from '@shadergradient/react';
import MaterialIcon from '@/components/MaterialIcon';
import ChatThread from '@/components/chats/ChatThread';
import ChatComposer from '@/components/chats/ChatComposer';
import VoicePanel from '@/components/chats/VoicePanel';
import UpgradePanel from '@/components/chats/UpgradePanel';
import AuthGuard from '@/components/auth/AuthGuard';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { supabase } from '@/lib/supabase';
import type {
  ActiveView,
  ChatAttachment,
  ChatMessage,
  ChatSummary,
  HealthStatus,
  LanguageMode,
  RagSource,
  ViewDensity,
} from '@/lib/types';

const LS_CHATS_KEY = 'vorsha_recent_chats_v2';
const LS_MESSAGES_KEY = 'vorsha_chat_messages_v2';
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function ChatsPage() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isAvatarMenuOpen, setIsAvatarMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const [activeView, setActiveView] = useState<ActiveView>('home');
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [recentChats, setRecentChats] = useState<ChatSummary[]>([]);
  const [chatMessages, setChatMessages] = useState<Record<string, ChatMessage[]>>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingChatId, setLoadingChatId] = useState<string | null>(null);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [autoPlayMessageId, setAutoPlayMessageId] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthStatus | null>(null);

  const [displayName, setDisplayName] = useState('Muntasir');
  const [phoneNumber, setPhoneNumber] = useState('01712-345678');
  const [nidNumber, setNidNumber] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [languageMode, setLanguageMode] = useState<LanguageMode>('bilingual');
  const isBn = languageMode === 'bn';
  const [viewDensity, setViewDensity] = useState<ViewDensity>('compact');
  const [settingsToast, setSettingsToast] = useState<string | null>(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  const avatarMenuRef = useRef<HTMLDivElement>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const homeFileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const userIdRef = useRef<string | null>(null);
  const activeChatIdRef = useRef<string | null>(null);
  const recentChatsRef = useRef<ChatSummary[]>([]);
  const chatMessagesRef = useRef<Record<string, ChatMessage[]>>({});
  const didInitViewRef = useRef(false);

  useEffect(() => {
    activeChatIdRef.current = activeChatId;
  }, [activeChatId]);

  useEffect(() => {
    recentChatsRef.current = recentChats;
  }, [recentChats]);

  useEffect(() => {
    chatMessagesRef.current = chatMessages;
  }, [chatMessages]);

  const showToast = useCallback((msg: string) => {
    setSettingsToast(msg);
    setTimeout(() => {
      setSettingsToast((cur) => (cur === msg ? null : cur));
    }, 2800);
  }, []);

  const persistLocal = useCallback(
    (nextChats: ChatSummary[], nextMsgs: Record<string, ChatMessage[]>) => {
      if (typeof window === 'undefined') return;
      try {
        localStorage.setItem(LS_CHATS_KEY, JSON.stringify(nextChats));
        // Strip transient blob: audio URLs before storing in localStorage
        const serializable: Record<string, ChatMessage[]> = {};
        for (const [cid, list] of Object.entries(nextMsgs)) {
          serializable[cid] = list.map((m) =>
            m.audioUrl?.startsWith('blob:') ? { ...m, audioUrl: undefined } : m
          );
        }
        localStorage.setItem(LS_MESSAGES_KEY, JSON.stringify(serializable));
      } catch {
        // ignore storage quota errors
      }
    },
    []
  );

  const refreshHealth = useCallback(async () => {
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      if (res.ok) {
        const data: HealthStatus = await res.json();
        setHealth(data);
      }
    } catch {
      setHealth(null);
    }
  }, []);

  useEffect(() => {
    refreshHealth();
    if (typeof window !== 'undefined') {
      try {
        const savedChats = localStorage.getItem(LS_CHATS_KEY);
        const savedMsgs = localStorage.getItem(LS_MESSAGES_KEY);
        if (savedChats) setRecentChats(JSON.parse(savedChats));
        if (savedMsgs) setChatMessages(JSON.parse(savedMsgs));
      } catch {
        // ignore parse errors
      }
      const params = new URLSearchParams(window.location.search);
      const viewParam = params.get('view');
      if (viewParam === 'settings') setActiveView('settings');
      else if (viewParam === 'upgrade' || viewParam === 'upgrades') setActiveView('upgrade');
      else if (viewParam === 'voice') setActiveView('voice');
      const promptParam = params.get('prompt');
      if (promptParam && promptParam.trim()) {
        setQuery(promptParam.trim());
      }
      didInitViewRef.current = true;
    }

    const loadAccountAndHistory = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      userIdRef.current = user.id;

      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, phone, nid_number, avatar_url, language_mode, view_density')
        .eq('id', user.id)
        .single();

      if (profile) {
        if (profile.full_name) setDisplayName(profile.full_name);
        if (profile.phone) setPhoneNumber(profile.phone);
        if (profile.nid_number) setNidNumber(profile.nid_number);
        if (profile.avatar_url) setAvatarUrl(profile.avatar_url);
        if (profile.language_mode) setLanguageMode(profile.language_mode as LanguageMode);
        if (profile.view_density) setViewDensity(profile.view_density as ViewDensity);
      } else if (user.user_metadata?.full_name) {
        setDisplayName(user.user_metadata.full_name);
      }

      const { data: chatRows } = await supabase
        .from('chats')
        .select('id, title, updated_at, created_at')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (chatRows) {
        const summaries: ChatSummary[] = chatRows.map((c) => ({
          id: c.id,
          title: c.title,
          updatedAt: c.updated_at || c.created_at,
        }));
        const localOnlyChats = recentChatsRef.current.filter((c) => !UUID_RE.test(c.id));
        const mergedSummaries = [...localOnlyChats, ...summaries];
        setRecentChats(mergedSummaries);

        const { data: msgRows, error: msgErr } = await supabase
          .from('messages')
          .select('id, chat_id, role, content, input_mode, sources, attachments, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: true });

        // Fallback if new optional columns haven't been added to SQL yet
        const finalMsgRows =
          !msgErr && msgRows
            ? msgRows
            : (
              await supabase
                .from('messages')
                .select('id, chat_id, role, content, created_at')
                .eq('user_id', user.id)
                .order('created_at', { ascending: true })
            ).data;

        if (finalMsgRows) {
          const grouped: Record<string, ChatMessage[]> = {};
          for (const [cid, list] of Object.entries(chatMessagesRef.current)) {
            if (!UUID_RE.test(cid) && list.length > 0) {
              grouped[cid] = list;
            }
          }
          for (const m of finalMsgRows as Array<{
            id: string;
            chat_id: string;
            role: 'user' | 'assistant';
            content: string;
            input_mode?: 'text' | 'voice';
            sources?: RagSource[];
            attachments?: ChatAttachment[];
            created_at?: string;
          }>) {
            if (!grouped[m.chat_id]) grouped[m.chat_id] = [];
            grouped[m.chat_id].push({
              id: m.id,
              role: m.role,
              content: m.content,
              inputMode: m.input_mode || 'text',
              sources: Array.isArray(m.sources) ? m.sources : undefined,
              attachments: Array.isArray(m.attachments) ? m.attachments : undefined,
              createdAt: m.created_at,
            });
          }
          // Preserve cached messages for any SQL chat that returned 0 rows
          for (const s of summaries) {
            if ((!grouped[s.id] || grouped[s.id].length === 0) && chatMessagesRef.current[s.id]?.length) {
              grouped[s.id] = chatMessagesRef.current[s.id];
            }
          }
          setChatMessages(grouped);
          persistLocal(mergedSummaries, grouped);
        }
      }
    };

    loadAccountAndHistory();
  }, [persistLocal, refreshHealth]);

  useEffect(() => {
    if (typeof window === 'undefined' || !didInitViewRef.current) return;
    const targetUrl =
      activeView === 'settings'
        ? '/chats?view=settings'
        : activeView === 'upgrade'
          ? '/chats?view=upgrade'
          : activeView === 'voice'
            ? '/chats?view=voice'
            : '/chats';
    if (window.location.pathname + window.location.search !== targetUrl) {
      window.history.replaceState(null, '', targetUrl);
    }
  }, [activeView]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (avatarMenuRef.current && !avatarMenuRef.current.contains(event.target as Node)) {
        setIsAvatarMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsAvatarMenuOpen(false);
        setIsSearchOpen(false);
      } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'n') {
        event.preventDefault();
        abortRef.current?.abort();
        setIsGenerating(false);
        setActiveChatId(null);
        setActiveView('home');
        setQuery('');
        setAttachments([]);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const ensureSqlChatId = useCallback(
    async (localChatId: string, title: string): Promise<string> => {
      const uid = userIdRef.current;
      if (!uid) return localChatId;
      if (UUID_RE.test(localChatId)) return localChatId;

      const { data: inserted } = await supabase
        .from('chats')
        .insert({ user_id: uid, title })
        .select('id')
        .single();

      if (inserted?.id) {
        return inserted.id as string;
      }
      return localChatId;
    },
    []
  );

  const saveTurnToSql = useCallback(
    async (
      chatId: string,
      title: string,
      userMsg: ChatMessage,
      assistantMsg: ChatMessage
    ): Promise<string> => {
      const uid = userIdRef.current;
      if (!uid) return chatId;

      const sqlChatId = await ensureSqlChatId(chatId, title);
      if (!UUID_RE.test(sqlChatId)) return chatId;

      const richRows = [
        {
          chat_id: sqlChatId,
          user_id: uid,
          role: 'user',
          content: userMsg.content,
          input_mode: userMsg.inputMode || 'text',
          sources: [],
          attachments: userMsg.attachments || [],
        },
        {
          chat_id: sqlChatId,
          user_id: uid,
          role: 'assistant',
          content: assistantMsg.content,
          input_mode: assistantMsg.inputMode || 'text',
          sources: assistantMsg.sources || [],
          attachments: [],
        },
      ];

      const { error } = await supabase.from('messages').insert(richRows);
      if (error) {
        // Fallback if optional columns aren't migrated yet
        await supabase.from('messages').insert([
          { chat_id: sqlChatId, user_id: uid, role: 'user', content: userMsg.content },
          { chat_id: sqlChatId, user_id: uid, role: 'assistant', content: assistantMsg.content },
        ]);
      }

      await supabase
        .from('chats')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', sqlChatId);

      return sqlChatId;
    },
    [ensureSqlChatId]
  );

  const remapChatId = useCallback(
    (oldId: string, newId: string) => {
      if (oldId === newId) return;
      const nextChats = recentChatsRef.current.map((c) => (c.id === oldId ? { ...c, id: newId } : c));
      const nextMsgs = { ...chatMessagesRef.current };
      if (nextMsgs[oldId]) {
        nextMsgs[newId] = nextMsgs[oldId];
        delete nextMsgs[oldId];
      }
      recentChatsRef.current = nextChats;
      chatMessagesRef.current = nextMsgs;
      setRecentChats(nextChats);
      setChatMessages(nextMsgs);
      persistLocal(nextChats, nextMsgs);
      if (activeChatIdRef.current === oldId) {
        activeChatIdRef.current = newId;
        setActiveChatId(newId);
      }
    },
    [persistLocal]
  );

  const handleSelectChat = useCallback(
    async (chatId: string) => {
      if (activeChatIdRef.current !== chatId && abortRef.current) {
        abortRef.current.abort();
        abortRef.current = null;
        setIsGenerating(false);
      }
      activeChatIdRef.current = chatId;
      setActiveChatId(chatId);
      setActiveView('chat');
      setIsMobileSidebarOpen(false);

      const existing = chatMessagesRef.current[chatId];
      if ((!existing || existing.length === 0) && UUID_RE.test(chatId) && userIdRef.current) {
        setLoadingChatId(chatId);
        try {
          const { data: msgRows, error: msgErr } = await supabase
            .from('messages')
            .select('id, chat_id, role, content, input_mode, sources, attachments, created_at')
            .eq('chat_id', chatId)
            .eq('user_id', userIdRef.current)
            .order('created_at', { ascending: true });

          const finalRows =
            !msgErr && msgRows
              ? msgRows
              : (
                await supabase
                  .from('messages')
                  .select('id, chat_id, role, content, created_at')
                  .eq('chat_id', chatId)
                  .eq('user_id', userIdRef.current)
                  .order('created_at', { ascending: true })
              ).data;

          if (finalRows && finalRows.length > 0) {
            const loaded: ChatMessage[] = (
              finalRows as Array<{
                id: string;
                role: 'user' | 'assistant';
                content: string;
                input_mode?: 'text' | 'voice';
                sources?: RagSource[];
                attachments?: ChatAttachment[];
                created_at?: string;
              }>
            ).map((m) => ({
              id: m.id,
              role: m.role,
              content: m.content,
              inputMode: m.input_mode || 'text',
              sources: Array.isArray(m.sources) ? m.sources : undefined,
              attachments: Array.isArray(m.attachments) ? m.attachments : undefined,
              createdAt: m.created_at,
            }));
            const nextMsgs = { ...chatMessagesRef.current, [chatId]: loaded };
            chatMessagesRef.current = nextMsgs;
            setChatMessages(nextMsgs);
            persistLocal(recentChatsRef.current, nextMsgs);
          }
        } finally {
          setLoadingChatId((cur) => (cur === chatId ? null : cur));
        }
      }
    },
    [persistLocal]
  );

  const handleNewChat = () => {
    abortRef.current?.abort();
    setIsGenerating(false);
    activeChatIdRef.current = null;
    setActiveChatId(null);
    setActiveView('home');
    setQuery('');
    setAttachments([]);
    setIsMobileSidebarOpen(false);
  };

  const handleDeleteChat = async (chatId: string) => {
    const nextChats = recentChatsRef.current.filter((c) => c.id !== chatId);
    const nextMsgs = { ...chatMessagesRef.current };
    delete nextMsgs[chatId];
    recentChatsRef.current = nextChats;
    chatMessagesRef.current = nextMsgs;
    setRecentChats(nextChats);
    setChatMessages(nextMsgs);
    persistLocal(nextChats, nextMsgs);

    if (activeChatIdRef.current === chatId) {
      activeChatIdRef.current = null;
      setActiveChatId(null);
      setActiveView('home');
    }
    if (userIdRef.current && UUID_RE.test(chatId)) {
      await supabase.from('chats').delete().eq('id', chatId);
    }
  };

  const handleStopGenerating = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsGenerating(false);
  };

  const handleSubmit = async (overrideText?: string) => {
    const prompt = (overrideText ?? query).trim();
    if (!prompt && attachments.length === 0) {
      setActiveView('voice');
      return;
    }

    const effectivePrompt = prompt || `Analyze attached document(s): ${attachments.map((a) => a.name).join(', ')}`;
    const sentAttachments = [...attachments];
    const isFollowUp = activeView === 'chat' && Boolean(activeChatId);
    const localChatId = isFollowUp && activeChatId ? activeChatId : `local-${Date.now()}`;
    const shortTitle = effectivePrompt.length > 36 ? `${effectivePrompt.slice(0, 36)}...` : effectivePrompt;

    const userMsg: ChatMessage = {
      id: makeId('u'),
      role: 'user',
      content: effectivePrompt,
      inputMode: 'text',
      attachments: sentAttachments.length > 0 ? sentAttachments : undefined,
      createdAt: new Date().toISOString(),
    };

    const priorMessages = isFollowUp && activeChatId ? chatMessages[activeChatId] || [] : [];
    const updatedForChat = [...priorMessages, userMsg];

    const nextChats = isFollowUp
      ? recentChats
      : [{ id: localChatId, title: shortTitle, updatedAt: new Date().toISOString() }, ...recentChats];
    const nextMsgs = { ...chatMessages, [localChatId]: updatedForChat };

    setRecentChats(nextChats);
    setChatMessages(nextMsgs);
    persistLocal(nextChats, nextMsgs);
    setActiveChatId(localChatId);
    setActiveView('chat');
    setQuery('');
    setAttachments([]);
    setIsGenerating(true);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedForChat.map((m) => ({ role: m.role, content: m.content })),
          languageMode,
          attachments: sentAttachments,
        }),
        signal: controller.signal,
      });

      const data = await res.json().catch(() => ({}));
      const assistantText = res.ok
        ? String(data?.text || '').trim() || (isBn ? 'কোনো উত্তর পাওয়া যায়নি।' : 'No response received.')
        : String(data?.error || `Local LLM error (${res.status})`);
      const sources: RagSource[] = res.ok && Array.isArray(data?.sources) ? data.sources : [];

      const assistantMsg: ChatMessage = {
        id: makeId('a'),
        role: 'assistant',
        content: assistantText,
        inputMode: 'text',
        sources,
        createdAt: new Date().toISOString(),
      };

      const withReply = [...updatedForChat, assistantMsg];
      setChatMessages((prev) => {
        const merged = { ...prev, [localChatId]: withReply };
        persistLocal(nextChats, merged);
        return merged;
      });

      if (res.ok) {
        const sqlId = await saveTurnToSql(localChatId, shortTitle, userMsg, assistantMsg);
        if (sqlId !== localChatId) remapChatId(localChatId, sqlId);
      }
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        const errMsg: ChatMessage = {
          id: makeId('a'),
          role: 'assistant',
          content:
            err instanceof Error
              ? err.message
              : 'Could not reach the local Ollama server (127.0.0.1:11434).',
          inputMode: 'text',
          createdAt: new Date().toISOString(),
        };
        setChatMessages((prev) => {
          const merged = { ...prev, [localChatId]: [...updatedForChat, errMsg] };
          persistLocal(nextChats, merged);
          return merged;
        });
      }
    } finally {
      setIsGenerating(false);
      if (abortRef.current === controller) abortRef.current = null;
    }
  };

  const handleVoiceTurn = useCallback(
    async (turn: {
      userText: string;
      assistantText: string;
      sources: RagSource[];
      audioUrl?: string;
    }) => {
      const existingId = activeChatIdRef.current;
      const localChatId = existingId || `local-${Date.now()}`;
      activeChatIdRef.current = localChatId;
      const shortTitle = turn.userText.length > 36 ? `${turn.userText.slice(0, 36)}...` : turn.userText;

      const userMsg: ChatMessage = {
        id: makeId('uv'),
        role: 'user',
        content: turn.userText,
        inputMode: 'voice',
        createdAt: new Date().toISOString(),
      };
      const assistantMsg: ChatMessage = {
        id: makeId('av'),
        role: 'assistant',
        content: turn.assistantText,
        inputMode: 'voice',
        sources: turn.sources,
        audioUrl: turn.audioUrl,
        createdAt: new Date().toISOString(),
      };

      setActiveChatId(localChatId);
      setRecentChats((prev) => {
        const exists = prev.some((c) => c.id === localChatId);
        const next = exists ? prev : [{ id: localChatId, title: shortTitle, updatedAt: new Date().toISOString() }, ...prev];
        setChatMessages((msgsPrev) => {
          const currentList = msgsPrev[localChatId] || [];
          const nextMsgs = { ...msgsPrev, [localChatId]: [...currentList, userMsg, assistantMsg] };
          persistLocal(next, nextMsgs);
          return nextMsgs;
        });
        return next;
      });

      const sqlId = await saveTurnToSql(localChatId, shortTitle, userMsg, assistantMsg);
      if (sqlId !== localChatId) {
        activeChatIdRef.current = sqlId;
        remapChatId(localChatId, sqlId);
      }
    },
    [persistLocal, remapChatId, saveTurnToSql]
  );

  const handleSpeakMessage = async (messageId: string, text: string) => {
    setSpeakingMessageId(messageId);
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          language: /[\u0980-\u09FF]/.test(text) ? 'bn' : 'en',
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showToast(data?.error || 'Local TTS is unavailable.');
        return;
      }
      const wavBlob = await res.blob();
      const audioUrl = URL.createObjectURL(wavBlob);
      const targetChatId = activeChatIdRef.current;
      if (targetChatId) {
        setAutoPlayMessageId(messageId);
        setChatMessages((prev) => ({
          ...prev,
          [targetChatId]: (prev[targetChatId] || []).map((m) =>
            m.id === messageId ? { ...m, audioUrl } : m
          ),
        }));
      }
    } catch {
      showToast('Could not connect to local TTS sidecar.');
    } finally {
      setSpeakingMessageId(null);
    }
  };

  const handleSaveSettings = async () => {
    setIsSavingSettings(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const { error } = await supabase.from('profiles').upsert({
        id: user.id,
        full_name: displayName,
        phone: phoneNumber,
        nid_number: nidNumber,
        avatar_url: avatarUrl,
        language_mode: languageMode,
        view_density: viewDensity,
        updated_at: new Date().toISOString(),
      });
      showToast(error ? error.message : isBn ? 'সেটিংস সংরক্ষিত হয়েছে' : 'Settings saved');
    } else {
      showToast(isBn ? 'সংরক্ষণ করতে লগ ইন করুন' : 'Please log in to save settings');
    }
    setIsSavingSettings(false);
  };

  const handleHomeFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    let extractedText: string | undefined;
    if (file.type.startsWith('text/') || /\.(txt|md|csv|json)$/i.test(file.name)) {
      try {
        extractedText = (await file.text()).slice(0, 6000);
      } catch {
        extractedText = undefined;
      }
    }
    setAttachments((prev) => [
      ...prev,
      { name: file.name, type: file.type || 'application/octet-stream', size: file.size, extractedText },
    ]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const filteredChats = searchTerm.trim()
    ? recentChats.filter((c) => c.title.toLowerCase().includes(searchTerm.trim().toLowerCase()))
    : recentChats;

  const activeMessages = activeChatId ? chatMessages[activeChatId] || [] : [];

  return (
    <AuthGuard>
      <div
        className={`flex h-screen h-[100dvh] w-full overflow-hidden bg-black text-white ${isBn ? 'font-[family-name:var(--font-bangla)]' : 'font-sans'
          }`}
      >
        {/* Global Floating Toast */}
        {settingsToast && (
          <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full border border-orange-200 bg-white/95 px-4 py-2 text-xs font-medium text-orange-800 shadow-lg backdrop-blur-md animate-[fadeSlideUp_0.25s_ease-out]">
            <MaterialIcon name="check_circle" size={16} className="text-[#ff5e00]" />
            <span>{settingsToast}</span>
          </div>
        )}

        {/* Mobile Sidebar Backdrop */}
        {isMobileSidebarOpen && (
          <div
            onClick={() => setIsMobileSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm md:hidden"
          />
        )}

        {/* =====================================================================
            LEFT DARK SIDEBAR
           ===================================================================== */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 flex w-[260px] shrink-0 flex-col justify-between bg-black px-3.5 py-4 transition-transform duration-200 md:static md:translate-x-0 ${isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
        >
          {/* Top Section */}
          <div className="flex flex-col gap-4 min-h-0 flex-1">
            {/* Brand Row */}
            <div className="flex items-center justify-between px-1.5">
              <Link href="/" className="flex items-center">
                <Image
                  src="/assets/logo/workdmark-color.svg"
                  alt="Vorsha"
                  width={140}
                  height={38}
                  className="h-8 w-auto brightness-0 invert"
                  priority
                />
              </Link>
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer md:hidden"
                aria-label="Close sidebar"
              >
                <MaterialIcon name="close" size={18} />
              </button>
            </div>

            {/* New Chat Button */}
            <button
              type="button"
              onClick={handleNewChat}
              className="flex w-full items-center justify-between rounded-full bg-[#FF5E00] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#ea5300] active:scale-[0.99] transition-all cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <MaterialIcon name="add" size={18} className="text-white" />
                <span>{isBn ? 'নতুন চ্যাট' : 'New chat'}</span>
              </span>
              <span className="rounded-full px-1 py-1 font-mono text-[10px] text-white">
                ⌘ N
              </span>
            </button>

            {/* Primary Nav */}
            <nav className="flex flex-col gap-1">
              <button
                type="button"
                onClick={() => setIsSearchOpen((prev) => !prev)}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-neutral-300 hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer"
              >
                <MaterialIcon name="search" size={18} className="text-neutral-400" />
                <span>{isBn ? 'চ্যাট খুঁজুন' : 'Search chat'}</span>
              </button>

              {isSearchOpen && (
                <div className="px-1.5 pb-1">
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={isBn ? 'ইতিহাস খুঁজুন...' : 'Filter history...'}
                    autoFocus
                    className="w-full rounded-lg border border-white/10 bg-white/[0.06] px-2.5 py-1.5 text-xs text-white placeholder:text-neutral-500 outline-none focus:border-[#ff5e00]/60"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={handleNewChat}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-neutral-300 hover:bg-white/[0.06] hover:text-white transition-colors cursor-pointer"
              >
                <MaterialIcon name="groups" size={18} className="text-neutral-400" />
                <span>{isBn ? 'সেবা সমূহ' : 'Services'}</span>
              </button>
            </nav>

            {/* Recent Chats */}
            <div className="mt-2 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto no-scrollbar">
              <span className="px-3 text-[11px] font-medium text-neutral-500">
                {isBn ? 'সাম্প্রতিক' : 'Recent'}
              </span>
              {filteredChats.length === 0 ? (
                <p className="px-3 py-2 text-xs text-neutral-500">
                  {isBn ? 'এখনো কোনো চ্যাট নেই' : 'No recent chats yet'}
                </p>
              ) : (
                filteredChats.map((chat) => {
                  const isActive = activeView === 'chat' && activeChatId === chat.id;
                  return (
                    <div
                      key={chat.id}
                      className="group relative shrink-0"
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectChat(chat.id)}
                        title={chat.title}
                        className={`flex w-full min-h-[38px] items-center rounded-xl px-3 py-2.5 pr-9 text-left text-xs transition-colors cursor-pointer ${isActive
                          ? 'bg-white/[0.12] text-white'
                          : 'text-neutral-300 hover:bg-white/[0.07] hover:text-white active:bg-white/[0.1]'
                          }`}
                      >
                        <span className="block w-full truncate">{chat.title}</span>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteChat(chat.id);
                        }}
                        aria-label="Delete chat"
                        className="pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100 absolute right-1.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-lg text-neutral-400 hover:bg-white/15 hover:text-red-400 transition-all cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Bottom Section */}
          <div className="flex flex-col gap-3 pt-2">
            {/* Subscription Callout Card */}
            <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-black p-4">
              <div className="pointer-events-none absolute inset-0 z-0">
                <ShaderGradientCanvas
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    pointerEvents: 'none',
                  }}
                  pointerEvents="none"
                  pixelDensity={1}
                  fov={45}
                >
                  <ShaderGradient
                    control="props"
                    animate="on"
                    brightness={1.2}
                    cAzimuthAngle={180}
                    cDistance={3.6}
                    cPolarAngle={90}
                    cameraZoom={1}
                    color1="#ff5005"
                    color2="#db8a3d"
                    color3="#e1a04a"
                    envPreset="city"
                    grain="on"
                    lightType="3d"
                    positionX={-1.4}
                    positionY={0}
                    positionZ={0}
                    range="disabled"
                    rangeEnd={40}
                    rangeStart={0}
                    reflection={0.1}
                    rotationX={0}
                    rotationY={10}
                    rotationZ={50}
                    shader="defaults"
                    type="plane"
                    uAmplitude={1}
                    uDensity={1.3}
                    uFrequency={5.5}
                    uSpeed={0.4}
                    uStrength={4}
                    uTime={0}
                    wireframe={false}
                  />
                </ShaderGradientCanvas>
              </div>

              <div className="relative z-10">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-white">Plus plan</p>
                  <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                    7 days left
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-white/85">
                  Unlimited chats &amp; priority access.
                </p>

                <button
                  type="button"
                  onClick={() => setActiveView('upgrade')}
                  className="mt-3 flex w-full items-center justify-center rounded-xl bg-white py-2 text-xs font-semibold text-black hover:bg-neutral-100 transition-colors cursor-pointer"
                >
                  Upgrade
                </button>
              </div>
            </div>

            {/* Footer Links & User Avatar */}
            <div className="flex flex-col gap-1 border-t border-white/[0.08] pt-2">
              <div className="relative" ref={avatarMenuRef}>
                <button
                  type="button"
                  onClick={() => setIsAvatarMenuOpen((prev) => !prev)}
                  aria-expanded={isAvatarMenuOpen}
                  aria-haspopup="menu"
                  aria-label="Account menu"
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-white/[0.06] transition-colors cursor-pointer"
                >
                  <div className="relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/15 bg-white/10 text-xs font-semibold text-white">
                    {avatarUrl ? (
                      <Image
                        src={avatarUrl}
                        alt={displayName || 'User'}
                        width={32}
                        height={32}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <span>{(displayName || 'U').charAt(0).toUpperCase()}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-white">{displayName || 'User'}</p>
                    <p className="truncate text-[10px] text-neutral-400">Plus plan</p>
                  </div>
                  <MaterialIcon name="expand_more" size={16} className="text-neutral-400" />
                </button>

                {isAvatarMenuOpen && (
                  <div
                    role="menu"
                    className="absolute bottom-full left-0 mb-2 w-full rounded-xl border border-white/10 bg-[#161616] p-1.5 text-white shadow-xl z-50"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsAvatarMenuOpen(false);
                        setActiveView('settings');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-neutral-200 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
                    >
                      <MaterialIcon name="person" size={16} className="text-neutral-400" />
                      <span>Profile</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsAvatarMenuOpen(false);
                        setActiveView('settings');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-neutral-200 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
                    >
                      <MaterialIcon name="auto_awesome" size={16} className="text-neutral-400" />
                      <span>Personalization</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsAvatarMenuOpen(false);
                        setActiveView('upgrade');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-orange-400 hover:bg-orange-500/10 transition-colors cursor-pointer"
                    >
                      <MaterialIcon name="credit_card" size={16} className="text-orange-400" />
                      <span>Upgrade</span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsAvatarMenuOpen(false);
                        setActiveView('settings');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-neutral-200 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
                    >
                      <MaterialIcon name="settings" size={16} className="text-neutral-400" />
                      <span>Settings</span>
                    </button>

                    <div className="my-1 border-t border-white/[0.08]" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={async () => {
                        setIsAvatarMenuOpen(false);
                        await supabase.auth.signOut();
                        router.push('/auth/login');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                    >
                      <MaterialIcon name="arrow_back" size={16} className="text-red-400" />
                      <span>Log out</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </aside>

        {/* =====================================================================
            RIGHT MAIN WHITE PANEL
           ===================================================================== */}
        <div className="flex flex-1 flex-col p-0 md:p-2.5 md:pl-0 min-w-0">
          <div className="flex flex-1 flex-col justify-between overflow-hidden bg-white text-black border-8 border-black md:border-0 rounded-2xl shadow-sm">
            {/* Top Bar */}
            <header className="flex w-full shrink-0 items-center justify-between px-4 py-3.5 sm:px-6">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsMobileSidebarOpen(true)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-200/70 md:hidden cursor-pointer"
                  aria-label="Open menu"
                >
                  <MaterialIcon name="apps" size={20} />
                </button>
              </div>

              <div className="flex items-center gap-2">
                {(activeView === 'home' || activeView === 'chat' || activeView === 'voice') && (
                  <button
                    type="button"
                    onClick={refreshHealth}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-neutral-800 hover:bg-neutral-200/60 transition-colors cursor-pointer"
                    title="Local model status (click to refresh)"
                  >
                    <span>{health?.ollamaModel || 'gemma3:4b'}</span>
                  </button>
                )}
              </div>
            </header>

            {/* Center Content / Embedded Views */}
            {activeView === 'settings' ? (
              <main className="w-full flex-1 px-4 py-4 sm:px-8 pb-24 overflow-y-auto no-scrollbar">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-4">
                  <div>
                    <h1 className="font-[family-name:var(--font-bangla)] text-xl font-bold text-neutral-900">
                      {isBn ? 'সেটিংস' : 'Settings'}
                    </h1>
                    <p className="font-[family-name:var(--font-bangla)] text-xs font-normal text-neutral-500 mt-0.5">
                      {isBn
                        ? 'আপনার নাগরিক প্রোফাইল, ভাষা এবং ইন্টারফেস পছন্দসমূহ পরিচালনা করুন।'
                        : 'Manage your citizen profile, language, and interface preferences.'}
                    </p>
                  </div>
                </div>

                <div className="divide-y divide-neutral-200">
                  <section className="flex flex-col gap-4 py-5 md:flex-row md:items-center md:gap-8">
                    <div className="md:w-56 shrink-0">
                      <h2 className="text-xs font-semibold text-neutral-900">
                        {isBn ? 'প্রোফাইল ছবি' : 'Profile photo'}
                      </h2>
                      <p className="mt-0.5 text-[11px] text-neutral-500">
                        {isBn ? 'আপনার নাগরিক অ্যাভাটার আপডেট করুন।' : 'Update your citizen avatar.'}
                      </p>
                    </div>
                    <div className="flex-1 flex items-center gap-4">
                      <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-neutral-200 bg-neutral-100 text-lg font-semibold text-neutral-500">
                        {avatarUrl ? (
                          <Image
                            src={avatarUrl}
                            alt={displayName || 'Profile'}
                            width={56}
                            height={56}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span>{(displayName || 'U').charAt(0).toUpperCase()}</span>
                        )}
                      </div>
                      <input
                        ref={avatarInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            if (typeof reader.result === 'string') setAvatarUrl(reader.result);
                          };
                          reader.readAsDataURL(file);
                        }}
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        rounded="full"
                        size="md"
                        onClick={() => avatarInputRef.current?.click()}
                      >
                        {isBn ? 'ছবি পরিবর্তন করুন' : 'Replace photo'}
                      </Button>
                    </div>
                  </section>

                  <section className="flex flex-col gap-4 py-5 md:flex-row md:gap-8">
                    <div className="md:w-56 shrink-0">
                      <h2 className="text-xs font-semibold text-neutral-900">
                        {isBn ? 'নাগরিক প্রোফাইল' : 'Citizen profile'}
                      </h2>
                      <p className="mt-0.5 text-[11px] text-neutral-500">
                        {isBn ? 'আপনার নাগরিক সহকারীকে ব্যক্তিগতকৃত করুন।' : 'Personalize your citizen assistant.'}
                      </p>
                    </div>
                    <div className="flex-1 max-w-md space-y-2.5">
                      <Input
                        type="text"
                        rounded="full"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder={isBn ? 'পূর্ণ নাম' : 'Full name'}
                      />
                      <Input
                        type="tel"
                        prefix="+880"
                        rounded="full"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="01712-345678"
                      />
                      <Input
                        type="text"
                        rounded="full"
                        value={nidNumber}
                        onChange={(e) => setNidNumber(e.target.value)}
                        placeholder={
                          isBn ? 'NID / জন্ম নিবন্ধন নম্বর (ঐচ্ছিক)' : 'NID / Birth Registration No. (Optional)'
                        }
                      />
                    </div>
                  </section>

                  <section className="flex flex-col gap-4 py-5 md:flex-row md:gap-8">
                    <div className="md:w-56 shrink-0">
                      <h2 className="text-xs font-semibold text-neutral-900">
                        {isBn ? 'ভাষার পছন্দ' : 'Language preference'}
                      </h2>
                      <p className="mt-0.5 text-[11px] text-neutral-500">
                        {isBn ? 'সহকারী ও ইন্টারফেসের ভাষা নির্বাচন করুন।' : 'Preferred assistant and UI language.'}
                      </p>
                    </div>
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3.5 max-w-xl">
                      {(
                        [
                          {
                            id: 'bilingual',
                            label: 'Bilingual (বাংলা + EN)',
                            title: 'স্বাগতম · Welcome',
                            lines: ['Smart NID', 'e-Passport', 'e-TIN'],
                            light: false,
                          },
                          {
                            id: 'bn',
                            label: 'বাংলা (Bengali)',
                            title: 'ভরসা সহকারী',
                            lines: ['স্মার্ট এনআইডি', 'ই-পাসপোর্ট', 'ভূমি সেবা'],
                            light: false,
                          },
                          {
                            id: 'en',
                            label: 'English (Official)',
                            title: 'Vorsha Assistant',
                            lines: ['Smart NID', 'e-Passport', 'Land Portal'],
                            light: true,
                          },
                        ] as const
                      ).map((opt) => {
                        const isSelected = languageMode === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setLanguageMode(opt.id)}
                            className="group text-left cursor-pointer focus:outline-none"
                          >
                            <div
                              className={`rounded-xl border p-2 transition-all ${isSelected
                                ? 'border-neutral-900 ring-1 ring-neutral-900/20 bg-neutral-50'
                                : 'border-neutral-200 bg-white hover:border-neutral-300'
                                }`}
                            >
                              <div
                                className={`rounded-lg p-2 ${opt.light
                                  ? 'bg-neutral-100 text-neutral-900 border border-neutral-200'
                                  : 'bg-neutral-900 text-white'
                                  }`}
                              >
                                <div className="flex items-center gap-1 mb-1.5">
                                  <span className="h-1.5 w-1.5 rounded-full bg-red-400" />
                                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                </div>
                                <div className="text-[9px] font-semibold truncate mb-1">{opt.title}</div>
                                <div className="space-y-1">
                                  {opt.lines.map((line) => (
                                    <div
                                      key={line}
                                      className={`rounded px-1.5 py-0.5 text-[8px] truncate ${opt.light ? 'bg-white text-neutral-700' : 'bg-white/10 text-white/75'
                                        }`}
                                    >
                                      {line}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                            <div
                              className={`mt-1.5 text-[11px] font-medium ${isSelected ? 'text-neutral-900' : 'text-neutral-500 group-hover:text-neutral-800'
                                }`}
                            >
                              {opt.label}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  <section className="flex flex-col gap-4 py-5 md:flex-row md:gap-8">
                    <div className="md:w-56 shrink-0">
                      <h2 className="text-xs font-semibold text-neutral-900">
                        {isBn ? 'ইন্টারফেস ভিউ' : 'Interface view'}
                      </h2>
                      <p className="mt-0.5 text-[11px] text-neutral-500">
                        {isBn ? 'সেবার তালিকা কীভাবে প্রদর্শিত হবে।' : 'How service lists are displayed.'}
                      </p>
                    </div>
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3.5 max-w-xl">
                      {(
                        [
                          { id: 'default', label: 'Default', gap: 'gap-1.5', bar: 'h-1.5', rows: 4 },
                          { id: 'compact', label: 'Compact', gap: 'gap-1', bar: 'h-1', rows: 5 },
                          { id: 'spacious', label: 'Spacious', gap: 'gap-2', bar: 'h-2', rows: 3 },
                        ] as const
                      ).map((opt) => {
                        const isSelected = viewDensity === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setViewDensity(opt.id)}
                            className="group text-left cursor-pointer focus:outline-none"
                          >
                            <div
                              className={`rounded-xl border p-2 transition-all ${isSelected
                                ? 'border-neutral-900 ring-1 ring-neutral-900/20 bg-neutral-50'
                                : 'border-neutral-200 bg-white hover:border-neutral-300'
                                }`}
                            >
                              <div className="rounded-lg bg-neutral-900 p-2">
                                <div className="text-[9px] font-medium text-white/80 mb-1.5">Services</div>
                                <div className={`flex flex-col ${opt.gap}`}>
                                  {Array.from({ length: opt.rows }).map((_, idx) => (
                                    <div key={idx} className="flex items-center gap-1.5">
                                      <span className="h-2 w-2 shrink-0 rounded-full bg-[#ff5e00]/80" />
                                      <span className={`${opt.bar} flex-1 rounded bg-white/20`} />
                                      <span className={`${opt.bar} w-5 rounded bg-white/10`} />
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                            <div
                              className={`mt-1.5 text-[11px] font-medium ${isSelected ? 'text-neutral-900' : 'text-neutral-500 group-hover:text-neutral-800'
                                }`}
                            >
                              {opt.label}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                </div>

                {/* Floating Fixed Orange Capsule (Bottom Middle on Mobile, Bottom Right on Desktop) */}
                <div className="fixed bottom-5 left-1/2 -translate-x-1/2 md:left-auto md:right-8 md:bottom-6 md:translate-x-0 z-30 flex items-center gap-2 rounded-full bg-[#ff5e00] p-1.5 shadow-[0_8px_24px_rgba(255,94,0,0.35)]">
                  <Button
                    type="button"
                    variant="ghost"
                    rounded="full"
                    onClick={() => setActiveView('home')}
                    className="text-white hover:bg-white/15 hover:text-white"
                  >
                    {isBn ? 'বাতিল' : 'Cancel'}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    rounded="full"
                    disabled={isSavingSettings}
                    onClick={handleSaveSettings}
                    className="border-0 bg-white text-[#ff5e00] hover:bg-neutral-100"
                  >
                    {isSavingSettings
                      ? isBn
                        ? 'সংরক্ষণ হচ্ছে...'
                        : 'Saving...'
                      : isBn
                        ? 'সংরক্ষণ করুন'
                        : 'Save changes'}
                  </Button>
                </div>
              </main>
            ) : activeView === 'upgrade' ? (
              <UpgradePanel onBack={() => setActiveView('home')} isBn={isBn} />
            ) : activeView === 'voice' ? (
              <VoicePanel
                onClose={() => setActiveView(activeChatId ? 'chat' : 'home')}
                languageMode={languageMode}
                history={activeMessages}
                onVoiceTurn={handleVoiceTurn}
              />
            ) : activeView === 'chat' ? (
              <main className="flex w-full flex-1 flex-col justify-between overflow-hidden px-4 py-4 sm:px-6 min-h-0">
                {loadingChatId === activeChatId && activeMessages.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center text-xs text-neutral-400">
                    {isBn ? 'চ্যাট লোড হচ্ছে...' : 'Loading chat...'}
                  </div>
                ) : (
                  <ChatThread
                    messages={activeMessages}
                    isGenerating={isGenerating}
                    isBn={isBn}
                    onSpeakMessage={handleSpeakMessage}
                    speakingMessageId={speakingMessageId}
                    autoPlayMessageId={autoPlayMessageId}
                  />
                )}
                <ChatComposer
                  value={query}
                  onChange={setQuery}
                  onSubmit={() => handleSubmit()}
                  onVoiceClick={() => setActiveView('voice')}
                  onStop={handleStopGenerating}
                  isGenerating={isGenerating}
                  attachments={attachments}
                  onAddAttachment={(att) => setAttachments((prev) => [...prev, att])}
                  onRemoveAttachment={(idx) => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                  placeholder={isBn ? 'আরও কিছু জিজ্ঞাসা করুন...' : 'Ask a follow-up...'}
                />
              </main>
            ) : (
              <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-between sm:justify-center px-4 py-6 sm:px-6">
                <div className="my-auto sm:my-0 text-center">
                  <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-neutral-900">
                    {isBn ? 'হ্যালো,' : 'Hello,'}{' '}
                    <span className="text-[#ff5e00]">{displayName || 'Muntasir'}</span>
                  </h1>
                  <p className="mt-1 text-2xl sm:text-3xl font-medium tracking-tight text-neutral-400">
                    {isBn
                      ? 'আপনার নাগরিক সেবাগুলো আরও সহজ করি।'
                      : "Let's make your citizen services easier."}
                  </p>
                  <p className="mt-2.5 text-xs sm:text-sm text-neutral-500">
                    {isBn
                      ? 'সরকারি সেবা, ফরম এবং তথ্যের জন্য আপনার অফলাইন লোকাল এআই সহকারী।'
                      : 'Your local offline AI assistant for government services, forms, and knowledge.'}
                  </p>
                </div>

                {/* Ask Anything Input Card */}
                <div className="mt-6 sm:mt-8 w-full">
                  {attachments.length > 0 && (
                    <div className="mb-2 flex flex-wrap gap-1.5">
                      {attachments.map((att, idx) => (
                        <span
                          key={`${att.name}-${idx}`}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#ff5e00]/30 bg-orange-50 px-3 py-1 text-[11px] font-medium text-neutral-800"
                        >
                          <MaterialIcon name="attach_file" size={12} className="text-[#ff5e00]" />
                          <span className="max-w-[180px] truncate">{att.name}</span>
                          <button
                            type="button"
                            onClick={() => setAttachments((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-neutral-400 hover:text-neutral-800 cursor-pointer"
                            aria-label={`Remove ${att.name}`}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="w-full rounded-2xl border border-neutral-200/90 bg-white p-4 shadow-[0_4px_20px_rgba(0,0,0,0.04)] focus-within:border-neutral-300 focus-within:shadow-[0_6px_24px_rgba(0,0,0,0.07)] transition-all">
                    <textarea
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      onKeyDown={handleKeyDown}
                      rows={2}
                      placeholder={isBn ? 'যেকোনো কিছু জিজ্ঞাসা করুন...' : 'Ask Anything...'}
                      className="w-full resize-none bg-transparent text-sm sm:text-base text-neutral-900 placeholder:text-neutral-400 outline-none"
                    />

                    <div className="mt-3 flex items-center justify-between">
                      <input
                        ref={homeFileInputRef}
                        type="file"
                        accept=".txt,.md,.csv,.pdf,.docx,.png,.jpg,.jpeg"
                        onChange={handleHomeFilePick}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => homeFileInputRef.current?.click()}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-neutral-200 bg-neutral-50 text-neutral-600 hover:bg-neutral-100 transition-colors cursor-pointer"
                        title="Attach document"
                        aria-label="Attach document"
                      >
                        <MaterialIcon name="add" size={18} />
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setActiveView('voice')}
                          className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-600 hover:text-neutral-900 transition-colors cursor-pointer"
                          title="Voice mode"
                          aria-label="Voice mode"
                        >
                          <MaterialIcon name="mic" size={18} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSubmit()}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-black text-white hover:bg-neutral-800 transition-colors cursor-pointer"
                          aria-label="Send"
                        >
                          <MaterialIcon name="arrow_upward" size={17} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </main>
            )}
          </div>
        </div>
      </div>
    </AuthGuard>
  );
}
