import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  MessagesSquare,
  X,
  Minus,
  Send,
  Headphones,
  ShoppingBag,
  Truck,
  Clock,
  Compass,
  Scissors,
  RotateCcw,
  CreditCard,
  FileText,
  ChevronRight,
  ChevronDown,
  ExternalLink,
  HelpCircle,
  PhoneCall,
} from 'lucide-react';
import chatService, { getStoredGuestToken } from '../../services/chatService';
import '../../styles/chat.css';

// Map FAQ questions or categories to appropriate icons
function getFaqIcon(displayOrder) {
  switch (displayOrder) {
    case 1:
      return <ShoppingBag size={15} className="bb-chat-faq-item-icon" />;
    case 2:
      return <Truck size={15} className="bb-chat-faq-item-icon" />;
    case 3:
      return <Clock size={15} className="bb-chat-faq-item-icon" />;
    case 4:
      return <Compass size={15} className="bb-chat-faq-item-icon" />;
    case 5:
      return <Scissors size={15} className="bb-chat-faq-item-icon" />;
    case 6:
      return <RotateCcw size={15} className="bb-chat-faq-item-icon" />;
    case 7:
      return <CreditCard size={15} className="bb-chat-faq-item-icon" />;
    case 8:
      return <FileText size={15} className="bb-chat-faq-item-icon" />;
    default:
      return <HelpCircle size={15} className="bb-chat-faq-item-icon" />;
  }
}

export default function ChatWidget() {
  const { i18n } = useTranslation();
  const currentLang = i18n.language === 'en' ? 'en' : 'bn';

  // Chat window visibility states
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Chat data states
  const [config, setConfig] = useState(null);
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [showFaqList, setShowFaqList] = useState(true);
  const [hasNewIncoming, setHasNewIncoming] = useState(false);

  // Refs for tracking DOM and polling
  const chatBodyRef = useRef(null);
  const messagesEndRef = useRef(null);
  const isNearBottomRef = useRef(true);
  const pollTimerRef = useRef(null);
  const pollAbortControllerRef = useRef(null);
  const isPollingRef = useRef(false);
  const lastMsgTimeRef = useRef(null);
  const seenMsgIdsRef = useRef(new Set());
  const closingTimerRef = useRef(null);
  const backoffDelayRef = useRef(2000);

  // Auto-scroll to bottom of messages
  const scrollToBottom = useCallback((smooth = true) => {
    if (chatBodyRef.current) {
      chatBodyRef.current.scrollTo({
        top: chatBodyRef.current.scrollHeight,
        behavior: smooth ? 'smooth' : 'auto',
      });
      isNearBottomRef.current = true;
      setHasNewIncoming(false);
    }
  }, []);

  // Track user scroll position in chat body
  const handleBodyScroll = useCallback(() => {
    const el = chatBodyRef.current;
    if (!el) return;
    const distanceToBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceToBottom < 75;
    isNearBottomRef.current = nearBottom;
    if (nearBottom) {
      setHasNewIncoming(false);
    }
  }, []);

  // Load Initial Public Config
  useEffect(() => {
    chatService
      .getConfig()
      .then((res) => {
        if (res?.success) {
          setConfig(res.data);
        }
      })
      .catch((err) => console.error('Chat config error:', err));
  }, []);

  // Initialize or restore conversation session
  const initOrRestoreChat = useCallback(async () => {
    try {
      const res = await chatService.initSession(currentLang);
      if (res?.success && res.data) {
        setConversation(res.data);
        setUnreadCount(res.data.unreadCustomerCount || 0);

        // Load initial messages
        const msgsRes = await chatService.getMessages();
        if (msgsRes?.success && msgsRes.data?.messages) {
          const loadedMsgs = msgsRes.data.messages;
          loadedMsgs.forEach((m) => {
            if (m._id) seenMsgIdsRef.current.add(m._id);
          });
          setMessages(loadedMsgs);
          if (loadedMsgs.length > 0) {
            lastMsgTimeRef.current = loadedMsgs[loadedMsgs.length - 1].createdAt;
          }
          setTimeout(() => scrollToBottom(false), 50);
        }
      }
    } catch (err) {
      console.error('Failed to init chat session:', err);
    }
  }, [currentLang, scrollToBottom]);

  // Open Chatbox
  const handleOpenChat = useCallback(() => {
    if (closingTimerRef.current) {
      clearTimeout(closingTimerRef.current);
      closingTimerRef.current = null;
    }
    setIsClosing(false);
    setIsOpen(true);
    setIsMinimized(false);
    setUnreadCount(0);
    chatService.markRead().catch(() => {});

    if (!conversation) {
      initOrRestoreChat();
    } else {
      setTimeout(() => scrollToBottom(false), 60);
    }
  }, [conversation, initOrRestoreChat, scrollToBottom]);

  // Close Chatbox with 220ms smooth closing animation
  const handleCloseChat = useCallback(() => {
    setIsClosing(true);
    closingTimerRef.current = setTimeout(() => {
      setIsOpen(false);
      setIsClosing(false);
      closingTimerRef.current = null;
    }, 220);
  }, []);

  // Minimize Chatbox
  const handleMinimizeChat = useCallback(() => {
    setIsMinimized(true);
  }, []);

  // Restore Minimized Chatbox
  const handleRestoreChat = useCallback(() => {
    setIsMinimized(false);
    setUnreadCount(0);
    chatService.markRead().catch(() => {});
    setTimeout(() => scrollToBottom(false), 50);
  }, [scrollToBottom]);

  // Toggle button click
  const handleToggleOpen = () => {
    if (isOpen && !isClosing) {
      handleCloseChat();
    } else {
      handleOpenChat();
    }
  };

  // Silent Background Message Synchronization Function
  const fetchNewMessages = useCallback(async () => {
    // Only poll if we have a conversation or an active guest token
    const hasToken = !!getStoredGuestToken();
    if (!conversation && !hasToken) return;
    if (isPollingRef.current) return;

    isPollingRef.current = true;

    // Create abort controller for request cancellation
    if (pollAbortControllerRef.current) {
      pollAbortControllerRef.current.abort();
    }
    pollAbortControllerRef.current = new AbortController();

    try {
      const since = lastMsgTimeRef.current;
      const res = await chatService.getMessages(since, pollAbortControllerRef.current.signal);

      if (res?.success && res.data) {
        // Reset error backoff
        backoffDelayRef.current = 2000;

        const incomingMsgs = res.data.messages || [];
        if (incomingMsgs.length > 0) {
          const fresh = incomingMsgs.filter((m) => m._id && !seenMsgIdsRef.current.has(m._id));

          if (fresh.length > 0) {
            fresh.forEach((m) => {
              seenMsgIdsRef.current.add(m._id);
              m._isNewAnim = true; // Flag for 180ms CSS animation
            });

            setMessages((prev) => [...prev, ...fresh]);
            lastMsgTimeRef.current = fresh[fresh.length - 1].createdAt;

            // Check scroll position: if user is near bottom, scroll smoothly; else show pill
            if (isOpen && !isMinimized && !isClosing) {
              if (isNearBottomRef.current) {
                setTimeout(() => scrollToBottom(true), 40);
              } else {
                setHasNewIncoming(true);
              }
              // Mark as read if user is viewing chat
              chatService.markRead().catch(() => {});
            } else {
              // If chat is closed or minimized, increment unread count for non-customer messages
              const nonCustomerCount = fresh.filter((m) => m.senderType !== 'customer').length;
              if (nonCustomerCount > 0) {
                setUnreadCount((prev) => prev + nonCustomerCount);
              }
            }
          }
        }

        // Update conversation metadata if returned
        if (res.data.conversation) {
          setConversation((prev) => ({
            ...prev,
            ...res.data.conversation,
          }));
        }
      }
    } catch (err) {
      if (err.name !== 'CanceledError' && err.name !== 'AbortError') {
        // Apply exponential backoff on network errors
        backoffDelayRef.current = Math.min(backoffDelayRef.current * 1.5, 30000);
      }
    } finally {
      isPollingRef.current = false;
    }
  }, [conversation, isOpen, isMinimized, isClosing, scrollToBottom]);

  // Adaptive HTTP Polling Lifecycle
  useEffect(() => {
    let isSubscribed = true;

    const runAdaptivePoll = async () => {
      if (!isSubscribed) return;

      await fetchNewMessages();

      if (!isSubscribed) return;

      // Determine next polling delay based on chat & tab state
      let nextDelay = 2000; // Default when chat is open: 2 seconds
      if (document.hidden) {
        nextDelay = 60000; // Hidden browser tab: 60 seconds
      } else if (!isOpen || isMinimized || isClosing) {
        nextDelay = 15000; // Minimized / closed chat: 15 seconds
      } else if (conversation?.status === 'resolved') {
        nextDelay = 20000; // Resolved: 20 seconds
      } else {
        nextDelay = Math.max(2000, backoffDelayRef.current);
      }

      pollTimerRef.current = setTimeout(runAdaptivePoll, nextDelay);
    };

    // Immediate sync when opening chat or when conversation starts
    if (isOpen && !isMinimized) {
      runAdaptivePoll();
    } else {
      pollTimerRef.current = setTimeout(runAdaptivePoll, 15000);
    }

    // Visibility change handler: immediate sync when tab becomes visible
    const handleVisibilityChange = () => {
      if (!document.hidden && isSubscribed) {
        if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
        runAdaptivePoll();
      }
    };

    // Network online handler: immediate sync when internet connection restored
    const handleOnline = () => {
      if (isSubscribed) {
        backoffDelayRef.current = 2000;
        if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
        runAdaptivePoll();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleOnline);

    return () => {
      isSubscribed = false;
      if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
      if (pollAbortControllerRef.current) pollAbortControllerRef.current.abort();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
    };
  }, [isOpen, isMinimized, isClosing, conversation?.id, conversation?.status, fetchNewMessages]);

  // Send Customer Message
  const handleSendMessage = async (textToSend = null) => {
    const raw = textToSend || inputText;
    if (!raw || !raw.trim() || isSending) return;

    const trimmed = raw.trim();
    if (!textToSend) setInputText('');
    setIsSending(true);

    const clientMsgId = `cli_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    // Optimistically append customer message
    const tempCustomerMsg = {
      _id: clientMsgId,
      conversationId: conversation?._id || conversation?.id,
      senderType: 'customer',
      messageText: trimmed,
      messageType: 'text',
      createdAt: new Date().toISOString(),
      _isNewAnim: true,
    };
    seenMsgIdsRef.current.add(clientMsgId);

    setMessages((prev) => [...prev, tempCustomerMsg]);
    setTimeout(() => scrollToBottom(true), 30);

    try {
      const res = await chatService.sendMessage({
        text: trimmed,
        clientMessageId: clientMsgId,
        language: currentLang,
      });

      if (res?.success && res.data) {
        const { newMessages, conversation: updatedConv } = res.data;
        if (newMessages && newMessages.length > 0) {
          setMessages((prev) => {
            const filtered = prev.filter((m) => m._id !== clientMsgId);
            newMessages.forEach((nm) => {
              if (nm._id) seenMsgIdsRef.current.add(nm._id);
            });
            return [...filtered, ...newMessages];
          });
          lastMsgTimeRef.current = newMessages[newMessages.length - 1].createdAt;
          setTimeout(() => scrollToBottom(true), 40);
        }
        if (updatedConv) {
          setConversation((prev) => ({ ...prev, ...updatedConv }));
        }

        // Trigger immediate silent poll to capture any instant response
        setTimeout(fetchNewMessages, 800);
      }
    } catch (err) {
      console.error('Send message failed:', err);
    } finally {
      setIsSending(false);
    }
  };

  // Select FAQ Question
  const handleSelectFaq = (faq) => {
    const qText = currentLang === 'en' ? faq.questionEn : faq.questionBn;
    handleSendMessage(qText);
  };

  // Keyboard Enter handler
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Handover to Human Agent
  const handleRequestHandover = async () => {
    try {
      const res = await chatService.requestHandover(currentLang);
      if (res?.success && res.data) {
        if (res.data.message) {
          const msg = res.data.message;
          if (msg._id) seenMsgIdsRef.current.add(msg._id);
          msg._isNewAnim = true;
          setMessages((prev) => [...prev, msg]);
          lastMsgTimeRef.current = msg.createdAt;
          setTimeout(() => scrollToBottom(true), 40);
        }
        if (res.data.conversation) {
          setConversation((prev) => ({ ...prev, ...res.data.conversation }));
        }
        // Poll immediately after handover
        setTimeout(fetchNewMessages, 500);
      }
    } catch (err) {
      console.error('Handover failed:', err);
    }
  };

  const isOnline = config?.isOnline ?? false;
  const whatsappUrl = config?.whatsappUrl || 'https://wa.me/8801791819719';
  const quickFaqs = config?.faqs || [];

  // If chatbot is explicitly disabled, hide widget
  if (config && config.chatbotEnabled === false) {
    return null;
  }

  return (
    <>
      {/* 1. Floating Chat Launcher Button with smooth rotation & hover scale */}
      <button
        type="button"
        className={`chat-launcher bb-chat-trigger-btn ${isOpen && !isClosing ? 'is-open' : ''}`}
        onClick={handleToggleOpen}
        aria-label={isOpen ? 'Close Chat' : 'Open Customer Support Chat'}
      >
        <span className="bb-chat-trigger-icon-wrap">
          {isOpen && !isClosing ? <X size={24} /> : <MessagesSquare size={24} />}
        </span>
        {unreadCount > 0 && (!isOpen || isMinimized) && (
          <span className="bb-chat-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {/* 2. Chat Window with smooth 280ms opening and 220ms closing animation */}
      {(isOpen || isClosing) && (
        <div
          className={`bb-chat-window ${isClosing ? 'bb-chat-closing' : 'bb-chat-entering'}`}
          style={{ display: isMinimized ? 'none' : 'flex' }}
          role="dialog"
          aria-labelledby="bb-chat-title"
        >
          {/* Header (#292929, #FFFFFF, 2px solid #D9C29A) */}
          <div className="bb-chat-header">
            <div className="d-flex align-items-center gap-2">
              <div className="bb-chat-header-icon-wrap">
                <Headphones size={18} />
              </div>
              <div className="d-flex flex-column">
                <h6 id="bb-chat-title" className="bb-chat-header-title">
                  {currentLang === 'en' ? 'Bostrobilash Support' : 'বস্ত্রবিলাস সহায়তা'}
                </h6>
                <div className="bb-chat-header-subtitle">
                  <span className={`bb-chat-status-dot ${isOnline ? 'online' : 'offline'}`} />
                  <span>
                    {isOnline
                      ? currentLang === 'en'
                        ? 'Admin Online • FAQ Ready'
                        : 'প্রতিনিধি অনলাইন • FAQ সক্রিয়'
                      : currentLang === 'en'
                      ? 'Admin Offline • FAQ Always Available'
                      : 'প্রতিনিধি অফলাইন • FAQ সর্বদা সক্রিয়'}
                  </span>
                </div>
              </div>
            </div>

            <div className="bb-chat-header-actions d-flex align-items-center gap-1">
              <button
                type="button"
                onClick={handleMinimizeChat}
                title={currentLang === 'en' ? 'Minimize' : 'মিনিমাইজ করুন'}
                aria-label="Minimize"
              >
                <Minus size={18} />
              </button>
              <button
                type="button"
                onClick={handleCloseChat}
                title={currentLang === 'en' ? 'Close' : 'বন্ধ করুন'}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Body / Message Stream Area */}
          <div
            className="bb-chat-body"
            ref={chatBodyRef}
            onScroll={handleBodyScroll}
          >
            {/* Human Support Handover Banner */}
            {conversation?.mode !== 'human' && (
              <div className="bb-chat-human-banner">
                <button
                  type="button"
                  className="bb-chat-human-btn"
                  onClick={handleRequestHandover}
                >
                  <Headphones size={15} />
                  <span>
                    {currentLang === 'en'
                      ? 'Chat with an Agent'
                      : 'প্রতিনিধির সাথে কথা বলুন'}
                  </span>
                </button>
              </div>
            )}

            {/* Messages Stream */}
            {messages.map((msg) => {
              const isCust = msg.senderType === 'customer';
              const isAdm = msg.senderType === 'admin';
              const isBot = msg.senderType === 'bot';
              const isSys = msg.senderType === 'system';

              // If message is a bot reply, find if it has an associated link from FAQ
              const matchingFaq = quickFaqs.find((f) => f._id === msg.faqId);
              const linkUrl = matchingFaq?.pageLink;

              return (
                <div
                  key={msg._id || msg.clientMessageId}
                  className={`bb-chat-message-row ${msg.senderType} ${
                    msg._isNewAnim ? 'bb-chat-msg-new' : ''
                  }`}
                >
                  <div className="bb-chat-bubble">
                    {/* Sender labels */}
                    {isAdm && (
                      <div className="bb-chat-admin-label">
                        {currentLang === 'en' ? 'Bostrobilash Support' : 'বস্ত্রবিলাস প্রতিনিধি'}
                      </div>
                    )}
                    {isBot && (
                      <div className="bb-chat-bot-label">
                        {currentLang === 'en' ? 'Automated Assistant' : 'স্বয়ংক্রিয় সহকারী'}
                      </div>
                    )}

                    <div>{msg.messageText}</div>

                    {/* Relevant Clickable Page Link */}
                    {linkUrl && (
                      <div className="mt-2 pt-1 border-top border-secondary">
                        <Link
                          to={linkUrl}
                          style={{
                            color: '#D9C29A',
                            fontSize: 13,
                            textDecoration: 'underline',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                          onClick={handleCloseChat}
                        >
                          <span>{currentLang === 'en' ? 'View Details Page' : 'সম্পর্কিত পেজ দেখুন'}</span>
                          <ExternalLink size={12} />
                        </Link>
                      </div>
                    )}

                    {/* Quick replies on bot messages */}
                    {msg.quickReplies && msg.quickReplies.length > 0 && (
                      <div className="mt-2 d-flex flex-wrap gap-1">
                        {msg.quickReplies.map((qr) => (
                          <button
                            key={qr.id}
                            type="button"
                            className="bb-chat-faq-item-btn"
                            style={{ padding: '4px 8px', fontSize: 12 }}
                            onClick={() => {
                              if (qr.payload === 'REQUEST_HUMAN_AGENT') {
                                handleRequestHandover();
                              } else {
                                handleSendMessage(
                                  currentLang === 'en' ? qr.labelEn : qr.labelBn
                                );
                              }
                            }}
                          >
                            {currentLang === 'en' ? qr.labelEn : qr.labelBn}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Message Timestamp */}
                  <div className="bb-chat-meta">
                    {msg.createdAt
                      ? new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : ''}
                  </div>
                </div>
              );
            })}

            {/* Default FAQ Questions Section */}
            {quickFaqs.length > 0 && conversation?.mode !== 'human' && (
              <div className="bb-chat-faq-section">
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="bb-chat-faq-heading">
                    {currentLang === 'en'
                      ? 'Frequently Asked Questions'
                      : 'সাধারণ জিজ্ঞাসাসমূহ (FAQ)'}
                  </span>
                  {messages.length > 1 && (
                    <button
                      type="button"
                      className="btn btn-link p-0 text-decoration-none"
                      style={{ color: '#D4D4D4', fontSize: 12 }}
                      onClick={() => setShowFaqList(!showFaqList)}
                    >
                      {showFaqList
                        ? currentLang === 'en'
                          ? 'Hide'
                          : 'লুকান'
                        : currentLang === 'en'
                        ? 'Show'
                        : 'দেখান'}
                    </button>
                  )}
                </div>

                {showFaqList && (
                  <div className="bb-chat-faq-grid">
                    {quickFaqs.map((faq) => {
                      const label = currentLang === 'en' ? faq.questionEn : faq.questionBn;
                      return (
                        <button
                          key={faq._id}
                          type="button"
                          className="bb-chat-faq-item-btn"
                          onClick={() => handleSelectFaq(faq)}
                        >
                          <div className="d-flex align-items-center gap-2">
                            {getFaqIcon(faq.displayOrder)}
                            <span>{label}</span>
                          </div>
                          <ChevronRight size={14} style={{ color: '#D9C29A' }} />
                        </button>
                      );
                    })}
                  </div>
                )}

                {!showFaqList && (
                  <button
                    type="button"
                    className="bb-chat-faq-return-btn"
                    onClick={() => setShowFaqList(true)}
                  >
                    <HelpCircle size={13} />
                    <span>
                      {currentLang === 'en'
                        ? 'Browse FAQ Topics'
                        : 'FAQ বিষয়সমূহ দেখুন'}
                    </span>
                  </button>
                )}
              </div>
            )}

            {/* Handover Waiting Notification */}
            {conversation?.mode === 'human' && (
              <div
                className="p-2 rounded text-center small"
                style={{
                  backgroundColor: 'rgba(7, 159, 149, 0.12)',
                  border: '1px solid #079F95',
                  color: '#079F95',
                  fontSize: 13,
                  lineHeight: 1.45,
                }}
              >
                {isOnline
                  ? currentLang === 'en'
                    ? 'Connected to Live Support. An agent will respond shortly.'
                    : 'লাইভ সাপোর্টে যুক্ত আছেন। শীঘ্রই প্রতিনিধি উত্তর দেবেন।'
                  : currentLang === 'en'
                  ? 'Our agents are currently offline. Please leave your message or reach us on WhatsApp.'
                  : 'প্রতিনিধিরা এখন অফলাইনে আছেন। বার্তা লিখে রাখুন বা হোয়াটসঅ্যাপে যোগাযোগ করুন।'}
              </div>
            )}

            <div ref={messagesEndRef} />

            {/* Floating New Message Indicator Pill (when user is scrolled up) */}
            {hasNewIncoming && (
              <button
                type="button"
                className="bb-chat-new-msg-pill"
                onClick={() => scrollToBottom(true)}
              >
                <ChevronDown size={14} />
                <span>
                  {currentLang === 'en' ? 'New Message' : 'নতুন বার্তা'}
                </span>
              </button>
            )}
          </div>

          {/* Footer & Input Area (#292929, #FFFFFF, Send Button #D9C29A) */}
          <div className="bb-chat-footer">
            <div className="bb-chat-input-row">
              <textarea
                className="bb-chat-textarea"
                rows={1}
                placeholder={
                  currentLang === 'en'
                    ? 'Ask a question or type a message...'
                    : 'যেকোনো প্রশ্ন লিখুন বা বার্তা পাঠান...'
                }
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={isSending}
              />
              <button
                type="button"
                className="bb-chat-send-btn"
                onClick={() => handleSendMessage()}
                disabled={!inputText.trim() || isSending}
                aria-label="Send Message"
              >
                <Send size={15} />
              </button>
            </div>

            <div className="bb-chat-footer-actions">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bb-chat-whatsapp-link"
              >
                <PhoneCall size={13} />
                <span>WhatsApp: +8801791819719</span>
              </a>

              <span className="bb-chat-footer-note">
                {currentLang === 'en' ? '24/7 Auto FAQ' : '২৪/৭ অটো সহায়তা'}
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
