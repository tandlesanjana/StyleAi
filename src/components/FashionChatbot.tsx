import React, { useState, useRef, useEffect } from 'react';
import { UserProfile, OutfitRecommendation, ChatMessage } from '../types';
import { useAuth } from '../context/AuthContext';
import { formatClientErrorMessage, safeParseJsonResponse } from '../utils/errorUtils';
import { apiFetch } from '../utils/apiClient';
import {
  Sparkles,
  X,
  Send,
  Trash2,
  Bot,
  User,
  RefreshCw,
} from 'lucide-react';
import { MarkdownMessage } from './MarkdownMessage';

interface FashionChatbotProps {
  userProfile?: UserProfile;
  currentOutfit?: OutfitRecommendation | null;
}

const INITIAL_GREETING: ChatMessage = {
  id: 'msg-init',
  sender: 'assistant',
  text: `Hello! I’m **StyleAI Assistant**, your personal fashion stylist.

I’m tuned to your style profile (Gender, Skin Tone, Body Silhouette) and current outfit recommendations.

Ask me anything like:
- *"Which colors suit my skin tone?"*
- *"What should I wear for a college event or interview?"*
- *"How can I style a black dress or jeans?"*
- *"What accessories or hairstyle match this outfit?"*`,
  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
};

const SUGGESTED_PROMPTS = [
  'Which colors suit my skin tone best?',
  'What should I wear for a college event?',
  'What outfit works best for a job interview?',
  'How can I style a black dress or blazer?',
  'What hairstyle and accessories match my look?',
  'What should I wear for a wedding guest look?',
];

export const FashionChatbot: React.FC<FashionChatbotProps> = ({
  userProfile,
  currentOutfit,
}) => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const chatStorageKey = user?.id ? `styleai_chat_history_${user.id}` : 'styleai_chat_history_guest';

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem(chatStorageKey);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [INITIAL_GREETING];
      }
    }
    return [INITIAL_GREETING];
  });

  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Reload history when active user changes
  useEffect(() => {
    const saved = localStorage.getItem(chatStorageKey);
    if (saved) {
      try {
        setMessages(JSON.parse(saved));
      } catch (e) {
        setMessages([INITIAL_GREETING]);
      }
    } else {
      setMessages([INITIAL_GREETING]);
    }
  }, [user?.id, chatStorageKey]);

  useEffect(() => {
    localStorage.setItem(chatStorageKey, JSON.stringify(messages));
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, chatStorageKey]);

  const handleSendMessage = async (textToSend?: string, replaceErrorMsgId?: string) => {
    const query = (textToSend || inputText).trim();
    if (!query || isLoading) return;

    const baseMessages = replaceErrorMsgId
      ? messages.filter((m) => m.id !== replaceErrorMsgId)
      : messages;

    const lastMessage = baseMessages[baseMessages.length - 1];
    const shouldAppendUserMsg = !(
      replaceErrorMsgId &&
      lastMessage?.sender === 'user' &&
      lastMessage.text === query
    );

    const userMsg: ChatMessage = {
      id: 'msg-' + Date.now(),
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextVisibleMessages = shouldAppendUserMsg ? [...baseMessages, userMsg] : baseMessages;
    const conversationForApi = nextVisibleMessages.filter((m) => !m.isError);

    setMessages(nextVisibleMessages);
    if (!textToSend) setInputText('');
    setIsLoading(true);

    try {
      const response = await apiFetch('/api/gemini/chat-assistant', {
        method: 'POST',
        body: JSON.stringify({
          messages: conversationForApi,
          userProfile,
          currentOutfit,
        }),
      });

      const { data, errorMessage } = await safeParseJsonResponse<{
        success?: boolean;
        reply?: string;
        error?: string;
      }>(response);

      if (response.ok && data?.success && data.reply) {
        const botMsg: ChatMessage = {
          id: 'msg-' + (Date.now() + 1),
          sender: 'assistant',
          text: data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages((prev) => [...prev, botMsg]);
      } else {
        const errorMsg: ChatMessage = {
          id: 'msg-err-' + Date.now(),
          sender: 'assistant',
          text: formatClientErrorMessage(
            data?.error ||
              errorMessage ||
              'Unable to generate a styling response right now. Please try again.'
          ),
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isError: true,
          retryPrompt: query,
        };
        setMessages((prev) => [...prev, errorMsg]);
      }
    } catch (error: unknown) {
      const errorMsg: ChatMessage = {
        id: 'msg-err-' + Date.now(),
        sender: 'assistant',
        text: formatClientErrorMessage(error),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isError: true,
        retryPrompt: query,
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearChat = () => {
    setMessages([INITIAL_GREETING]);
    localStorage.removeItem(chatStorageKey);
  };

  return (
    <>
      {/* Floating Trigger Button */}
      <div className="fixed bottom-5 right-5 z-50">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className="group px-4 py-3.5 rounded-full bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] border border-[#E5D1A8]/40 shadow-xl hover:shadow-2xl transition-all duration-200 active:scale-95 flex items-center justify-center gap-2.5"
          aria-label={isOpen ? 'Close StyleAI Fashion Assistant' : 'Open StyleAI Fashion Assistant'}
          aria-expanded={isOpen}
        >
          {isOpen ? (
            <X className="w-5 h-5 text-[#E5D1A8]" />
          ) : (
            <Sparkles className="w-5 h-5 text-[#E5D1A8]" />
          )}
          <span className="hidden sm:inline-block font-serif font-semibold text-sm tracking-tight pr-0.5">
            StyleAI Assistant
          </span>
        </button>
      </div>

      {/* Floating Chat Drawer */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="StyleAI Fashion Assistant"
          className="fixed bottom-20 right-3 sm:right-5 z-50 w-[calc(100vw-1.5rem)] sm:w-[410px] h-[560px] max-h-[80dvh] bg-white text-[#231F1D] rounded-3xl border border-[#E5DACB] shadow-2xl flex flex-col overflow-hidden animate-fadeIn"
        >
          {/* Header */}
          <div className="bg-[#F3EDE4] px-4 py-3.5 border-b border-[#E5DACB] flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-2xl bg-[#231F1D] text-[#E5D1A8] flex items-center justify-center shadow-xs shrink-0">
                <Bot className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-serif font-semibold text-base text-[#231F1D] leading-tight truncate">
                  StyleAI Assistant
                </h3>
                <p className="text-[11px] text-[#6E655E] truncate">
                  {userProfile?.skinTone
                    ? `Skin Tone: ${userProfile.skinTone}`
                    : 'Personal Fashion Stylist'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleClearChat}
                className="p-2 rounded-xl hover:bg-[#EBE3D7] text-[#6E655E] hover:text-[#231F1D] transition-colors"
                title="Clear Chat History"
                aria-label="Clear chat history"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-2 rounded-xl hover:bg-[#EBE3D7] text-[#6E655E] hover:text-[#231F1D] transition-colors"
                title="Close Chat"
                aria-label="Close chat"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>
          </div>

          {/* User Context Banner */}
          {userProfile && (
            <div className="bg-[#FAF7F2] px-4 py-2 border-b border-[#EBE3D7] text-[11px] text-[#59514B] flex items-center justify-between gap-2 shrink-0">
              <span className="truncate">
                Styling for{' '}
                <strong className="font-semibold text-[#231F1D]">{userProfile.name}</strong>
                {userProfile.gender ? ` · ${userProfile.gender}` : ''}
              </span>
              {userProfile.skinTone && (
                <span className="bg-[#F6E9EC] text-[#7A3646] border border-[#EBC7CF] px-2 py-0.5 rounded-md font-medium shrink-0 text-[10px]">
                  {userProfile.skinTone}
                </span>
              )}
            </div>
          )}

          {/* Chat Messages Body */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#FAF7F2] text-xs font-sans scrollbar-thin">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex items-start gap-2.5 ${
                  msg.sender === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {msg.sender === 'assistant' && (
                  <div className="w-7 h-7 rounded-full bg-[#F5ECD9] border border-[#E5D1A8] text-[#7A3646] flex items-center justify-center shrink-0 mt-0.5">
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                )}

                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-3 leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-[#231F1D] text-[#FAF7F2] rounded-tr-sm shadow-xs'
                      : msg.isError
                      ? 'bg-[#FDF2F4] text-[#7A2E3A] border border-[#EBC7CF] rounded-tl-sm space-y-2'
                      : 'bg-white text-[#362F2B] border border-[#E5DACB] rounded-tl-sm shadow-2xs space-y-2'
                  }`}
                >
                  {msg.sender === 'assistant' && !msg.isError ? (
                    <MarkdownMessage content={msg.text} />
                  ) : (
                    <div className="whitespace-pre-wrap">{msg.text}</div>
                  )}

                  {msg.isError && msg.retryPrompt && (
                    <button
                      type="button"
                      onClick={() => handleSendMessage(msg.retryPrompt, msg.id)}
                      disabled={isLoading}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] text-[11px] font-semibold transition-colors disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3 h-3 ${isLoading ? 'animate-spin' : ''}`} />
                      <span>Retry</span>
                    </button>
                  )}

                  <span
                    className={`block text-[10px] mt-1.5 text-right ${
                      msg.sender === 'user' ? 'text-[#C8BDB2]' : 'text-[#8C8178]'
                    }`}
                  >
                    {msg.timestamp}
                  </span>
                </div>

                {msg.sender === 'user' && (
                  <div className="w-7 h-7 rounded-full bg-[#EBE3D7] border border-[#D8CBB9] text-[#59514B] flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-[#F5ECD9] border border-[#E5D1A8] text-[#7A3646] flex items-center justify-center shrink-0">
                  <Sparkles className="w-3.5 h-3.5 animate-spin" />
                </div>
                <div className="bg-white rounded-2xl rounded-tl-sm px-4 py-3 border border-[#E5DACB] text-[#6E655E] text-xs flex items-center gap-2 shadow-2xs">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#9E5263]" />
                  <span>Curating personalized fashion advice…</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompts Carousel */}
          <div className="px-3 py-2.5 bg-white border-t border-[#EBE3D7] overflow-x-auto scrollbar-none shrink-0 flex items-center gap-1.5">
            {SUGGESTED_PROMPTS.map((prompt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleSendMessage(prompt)}
                disabled={isLoading}
                className="px-3 py-1.5 rounded-full bg-[#FAF7F2] hover:bg-[#F6E9EC] text-[#59514B] hover:text-[#7A3646] border border-[#E5DACB] hover:border-[#D9A7B3] text-[11px] font-medium whitespace-nowrap transition-colors shrink-0 disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input Footer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-3 bg-white border-t border-[#E5DACB] flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask about outfits, colors, hairstyles, interviews…"
              className="flex-1 bg-[#FAF7F2] text-[#231F1D] placeholder-[#8C8178] text-xs px-3.5 py-2.5 rounded-xl border border-[#E0D4C4] focus:outline-none focus:border-[#7A3646] focus:ring-2 focus:ring-[#7A3646]/15 transition-all"
            />
            <button
              type="submit"
              disabled={isLoading || !inputText.trim()}
              aria-label="Send message"
              className="p-2.5 rounded-xl bg-[#231F1D] hover:bg-[#7A3646] text-[#FAF7F2] disabled:opacity-40 transition-colors shadow-xs shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
