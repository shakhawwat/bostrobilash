import React, { useState, useEffect, useRef } from 'react';
import adminChatService from '../services/adminChatService';
import {
  MessageSquare,
  Search,
  CheckCircle,
  Clock,
  Send,
  HelpCircle,
  Settings,
  Plus,
  Trash2,
  Edit2,
  RefreshCw,
  User,
  Phone,
  Calendar,
  ToggleLeft,
  ToggleRight,
  ShieldCheck
} from 'lucide-react';

const API_BASE = '/api/v1/admin/chat';

export default function AdminLiveChat() {
  const [activeTab, setActiveTab] = useState('inbox'); // 'inbox' | 'faqs' | 'settings'

  // Inbox state
  const [conversations, setConversations] = useState([]);
  const [selectedConv, setSelectedConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [replyText, setReplyText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);

  // FAQ State
  const [faqs, setFaqs] = useState([]);
  const [faqModalOpen, setFaqModalOpen] = useState(false);
  const [editingFaq, setEditingFaq] = useState(null);
  const [faqForm, setFaqForm] = useState({
    questionBn: '',
    questionEn: '',
    answerBn: '',
    answerEn: '',
    keywords: '',
    category: 'general',
    priority: 0,
    displayOrder: 0,
    pageLink: '',
    isActive: true,
    showAsQuickReply: true,
  });

  // Settings State
  const [settings, setSettings] = useState(null);

  const messagesEndRef = useRef(null);
  const messagesScrollRef = useRef(null);
  const isNearBottomRef = useRef(true);
  const pollTimerRef = useRef(null);

  const scrollToBottom = (smooth = true) => {
    if (messagesScrollRef.current) {
      messagesScrollRef.current.scrollTo({
        top: messagesScrollRef.current.scrollHeight,
        behavior: smooth ? 'smooth' : 'auto',
      });
      isNearBottomRef.current = true;
    }
  };

  const handleMessagesScroll = () => {
    const el = messagesScrollRef.current;
    if (!el) return;
    const distanceToBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    isNearBottomRef.current = distanceToBottom < 75;
  };

  // Load conversations
  const loadConversations = async () => {
    try {
      const res = await adminChatService.getConversations(statusFilter, searchQuery);
      if (res?.success) {
        setConversations(res.data.conversations || []);
      }
    } catch (err) {
      console.error('Error fetching conversations:', err);
    }
  };

  // Load FAQs
  const loadFaqs = async () => {
    try {
      const res = await adminChatService.getFaqs();
      if (res?.success) {
        setFaqs(res.data || []);
      }
    } catch (err) {
      console.error('Error fetching FAQs:', err);
    }
  };

  // Load Settings
  const loadSettings = async () => {
    try {
      const res = await adminChatService.getSettings();
      if (res?.success) {
        setSettings(res.data);
      }
    } catch (err) {
      console.error('Error fetching settings:', err);
    }
  };

  useEffect(() => {
    loadConversations();
    loadFaqs();
    loadSettings();
  }, [statusFilter, searchQuery]);

  // Polling for conversations and active messages
  useEffect(() => {
    let isSubscribed = true;

    const poll = async () => {
      if (document.hidden) return;

      try {
        const cRes = await adminChatService.getConversations(statusFilter, searchQuery);
        if (isSubscribed && cRes?.success) {
          setConversations(cRes.data.conversations || []);
        }

        if (isSubscribed && selectedConv?._id) {
          const mRes = await adminChatService.getMessages(selectedConv._id);
          if (isSubscribed && mRes?.success) {
            const newMsgs = mRes.data.messages || [];
            setMessages((prev) => {
              if (newMsgs.length > prev.length) {
                if (isNearBottomRef.current) {
                  setTimeout(() => scrollToBottom(true), 50);
                }
              }
              return newMsgs;
            });
          }
        }
      } catch (err) {
        console.error('Polling error:', err);
      } finally {
        if (isSubscribed) {
          pollTimerRef.current = setTimeout(poll, 3000);
        }
      }
    };

    pollTimerRef.current = setTimeout(poll, 3000);

    const handleVisibilityChange = () => {
      if (!document.hidden && isSubscribed) {
        if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
        poll();
      }
    };

    const handleOnline = () => {
      if (isSubscribed) {
        if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
        poll();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleOnline);

    return () => {
      isSubscribed = false;
      if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
    };
  }, [selectedConv?._id, statusFilter, searchQuery]);

  // Select conversation
  const handleSelectConv = async (conv) => {
    setSelectedConv(conv);
    setIsLoadingMessages(true);
    try {
      const res = await adminChatService.getMessages(conv._id);
      if (res?.success) {
        setMessages(res.data.messages || []);
        setTimeout(() => scrollToBottom(false), 50);
      }
      await adminChatService.markRead(conv._id);
      setConversations((prev) =>
        prev.map((c) => (c._id === conv._id ? { ...c, unreadAdminCount: 0 } : c))
      );
    } catch (err) {
      console.error('Error loading messages:', err);
    } finally {
      setIsLoadingMessages(false);
    }
  };

  // Reply to selected conversation
  const handleSendReply = async () => {
    if (!replyText.trim() || !selectedConv || isSending) return;

    setIsSending(true);
    const text = replyText.trim();

    try {
      const res = await adminChatService.replyMessage(selectedConv._id, text);
      if (res?.success) {
        setMessages((prev) => [...prev, res.data.message]);
        setSelectedConv((prev) => ({
          ...prev,
          status: 'active',
          mode: 'human',
          lastMessageText: text,
        }));
        setReplyText('');
        setTimeout(() => scrollToBottom(true), 40);
        loadConversations();
      } else {
        alert(res?.message || 'Failed to send message');
      }
    } catch (err) {
      console.error('Error sending reply:', err);
      alert(err.response?.data?.message || err.message || 'Failed to send reply');
    } finally {
      setIsSending(false);
    }
  };

  // Update status (resolve/reopen)
  const handleUpdateStatus = async (newStatus) => {
    if (!selectedConv) return;
    try {
      const res = await adminChatService.updateStatus(selectedConv._id, newStatus);
      if (res?.success) {
        setSelectedConv((prev) => ({ ...prev, status: newStatus }));
        setConversations((prev) =>
          prev.map((c) => (c._id === selectedConv._id ? { ...c, status: newStatus } : c))
        );
        const mRes = await adminChatService.getMessages(selectedConv._id);
        if (mRes?.success) {
          setMessages(mRes.data.messages);
        }
      }
    } catch (err) {
      console.error('Error updating status:', err);
    }
  };

  // Insert predefined FAQ answer into reply
  const handleInsertFaq = (faq) => {
    const textToInsert = faq.answerEn || faq.answerBn;
    setReplyText((prev) => (prev ? `${prev}\n\n${textToInsert}` : textToInsert));
  };

  // Save FAQ (Create or Update)
  const handleSaveFaq = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...faqForm,
        keywords:
          typeof faqForm.keywords === 'string'
            ? faqForm.keywords.split(',').map((k) => k.trim()).filter(Boolean)
            : faqForm.keywords,
      };

      if (editingFaq) {
        await adminChatService.updateFaq(editingFaq._id, payload);
      } else {
        await adminChatService.createFaq(payload);
      }
      setFaqModalOpen(false);
      setEditingFaq(null);
      loadFaqs();
    } catch (err) {
      console.error('Error saving FAQ:', err);
      alert('Failed to save FAQ: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleDeleteFaq = async (id) => {
    if (!window.confirm('Are you sure you want to delete this FAQ?')) return;
    try {
      await adminChatService.deleteFaq(id);
      loadFaqs();
    } catch (err) {
      console.error('Error deleting FAQ:', err);
    }
  };

  // Save Settings
  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      const res = await adminChatService.updateSettings(settings);
      if (res?.success) {
        alert('Chat settings updated successfully!');
      }
    } catch (err) {
      console.error('Error updating settings:', err);
      alert('Failed to update settings');
    }
  };

  return (
    <div className="bb-admin-page">
      {/* Top Header & Tabs */}
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h1 className="h3 fw-bold mb-1" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
            Live Chat & Customer Support
          </h1>
          <p className="text-secondary small mb-0">
            Real-time customer messaging, quick FAQ automated responses, and agent availability
          </p>
        </div>

        <div className="d-flex gap-2">
          <button
            type="button"
            className={`btn btn-sm d-flex align-items-center gap-2 ${
              activeTab === 'inbox' ? 'bb-btn-primary' : 'btn-outline-secondary'
            }`}
            style={{ height: '44px', fontWeight: 600 }}
            onClick={() => setActiveTab('inbox')}
          >
            <MessageSquare size={18} />
            <span>Inbox</span>
          </button>
          <button
            type="button"
            className={`btn btn-sm d-flex align-items-center gap-2 ${
              activeTab === 'faqs' ? 'bb-btn-primary' : 'btn-outline-secondary'
            }`}
            style={{ height: '44px', fontWeight: 600 }}
            onClick={() => setActiveTab('faqs')}
          >
            <HelpCircle size={18} />
            <span>FAQ Knowledge Base</span>
          </button>
          <button
            type="button"
            className={`btn btn-sm d-flex align-items-center gap-2 ${
              activeTab === 'settings' ? 'bb-btn-primary' : 'btn-outline-secondary'
            }`}
            style={{ height: '44px', fontWeight: 600 }}
            onClick={() => setActiveTab('settings')}
          >
            <Settings size={18} />
            <span>Settings</span>
          </button>
        </div>
      </div>

      {/* TAB 1: INBOX */}
      {activeTab === 'inbox' && (
        <div
          className="row g-3"
          style={{ height: 'calc(100vh - 200px)', minHeight: 620 }}
        >
          {/* Left Panel: Conversations List */}
          <div className="col-12 col-md-4 col-lg-3 d-flex flex-column h-100">
            <div className="bb-admin-card h-100 p-3 d-flex flex-column">
              {/* Search & Filter */}
              <div className="mb-3">
                <div className="input-group mb-2">
                  <span className="input-group-text bg-white border-end-0 text-secondary">
                    <Search size={16} />
                  </span>
                  <input
                    type="text"
                    className="form-control border-start-0"
                    placeholder="Search chats..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <div className="btn-group w-100">
                  {['all', 'waiting', 'active', 'resolved'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`btn btn-sm text-capitalize ${
                        statusFilter === st ? 'btn-dark' : 'btn-outline-secondary'
                      }`}
                      style={{ fontSize: '0.8rem', fontWeight: 600 }}
                      onClick={() => setStatusFilter(st)}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Conversations scroll area */}
              <div className="flex-grow-1 overflow-auto pe-1">
                {conversations.length === 0 ? (
                  <div className="text-center py-5 text-secondary small">
                    No conversations found
                  </div>
                ) : (
                  conversations.map((c) => {
                    const isSelected = selectedConv?._id === c._id;
                    return (
                      <div
                        key={c._id}
                        className={`p-3 mb-2 rounded-3 border`}
                        style={{
                          cursor: 'pointer',
                          transition: 'all 0.15s',
                          backgroundColor: isSelected ? '#FAF8F5' : '#FFFFFF',
                          borderColor: isSelected ? 'var(--admin-primary, #650D23)' : 'var(--admin-border, #E1E5EA)',
                        }}
                        onClick={() => handleSelectConv(c)}
                      >
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <span className="fw-bold small text-truncate text-dark" style={{ maxWidth: 130 }}>
                            {c.customerName || `Guest (${c._id.slice(-4)})`}
                          </span>
                          <span
                            className={`bb-status-badge ${
                              c.status === 'waiting'
                                ? 'status-unpaid'
                                : c.status === 'active'
                                ? 'status-active'
                                : 'status-inactive'
                            }`}
                            style={{ fontSize: 10, padding: '2px 8px' }}
                          >
                            {c.status}
                          </span>
                        </div>
                        <div
                          className="text-truncate text-secondary"
                          style={{ fontSize: 12, maxWidth: 200, lineHeight: 1.35 }}
                        >
                          {c.lastMessagePreview || c.lastMessageText || 'Conversation started'}
                        </div>
                        <div className="d-flex justify-content-between align-items-center mt-2">
                          <span className="text-secondary" style={{ fontSize: 11 }}>
                            {new Date(c.updatedAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          {c.unreadAdminCount > 0 && (
                            <span className="badge rounded-pill bg-danger" style={{ fontSize: 10 }}>
                              {c.unreadAdminCount} new
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Center Panel: Messages & Reply */}
          <div className="col-12 col-md-5 col-lg-6 d-flex flex-column h-100">
            <div className="bb-admin-card h-100 d-flex flex-column overflow-hidden">
              {selectedConv ? (
                <>
                  {/* Top Conv Header */}
                  <div className="p-3 border-bottom d-flex justify-content-between align-items-center bg-light">
                    <div>
                      <span className="fw-bold text-dark fs-6">
                        {selectedConv.customerName || `Guest (${selectedConv._id.slice(-4)})`}
                      </span>
                      <span className="badge bg-white text-secondary border ms-2 small">
                        Mode: {selectedConv.mode}
                      </span>
                    </div>

                    <div className="d-flex gap-2">
                      {selectedConv.status !== 'resolved' ? (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-success d-flex align-items-center gap-1"
                          onClick={() => handleUpdateStatus('resolved')}
                          style={{ fontWeight: 600 }}
                        >
                          <CheckCircle size={15} />
                          Resolve
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-warning d-flex align-items-center gap-1"
                          onClick={() => handleUpdateStatus('active')}
                          style={{ fontWeight: 600 }}
                        >
                          Reopen
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Messages Scroll Area */}
                  <div
                    className="flex-grow-1 p-3 overflow-auto d-flex flex-column gap-2"
                    style={{ backgroundColor: '#F9FAFB' }}
                    ref={messagesScrollRef}
                    onScroll={handleMessagesScroll}
                  >
                    {isLoadingMessages ? (
                      <div className="text-center py-5 text-secondary">
                        <div className="spinner-border spinner-border-sm me-2" role="status"></div>
                        Loading message thread...
                      </div>
                    ) : (
                      messages.map((m) => {
                        const isAdm = m.senderType === 'admin';
                        const isSys = m.senderType === 'system';
                        return (
                          <div
                            key={m._id}
                            className={`d-flex flex-column ${
                              isAdm
                                ? 'align-self-end'
                                : isSys
                                ? 'align-self-center'
                                : 'align-self-start'
                            }`}
                            style={{ maxWidth: '80%' }}
                          >
                            <div
                              className="p-3 rounded-3 shadow-sm"
                              style={{
                                backgroundColor: isAdm
                                  ? '#F5EBEE'
                                  : isSys
                                  ? '#F8FAFC'
                                  : '#EAF1FF',
                                color: isAdm ? '#650D23' : isSys ? '#475569' : '#172033',
                                border: isAdm
                                  ? '1px solid #FECDD3'
                                  : isSys
                                  ? '1px dashed #CBD5E1'
                                  : '1px solid #BFDBFE',
                                fontSize: 15,
                                lineHeight: 1.5,
                              }}
                            >
                              <div
                                className="fw-bold mb-1"
                                style={{
                                  fontSize: 11,
                                  color: isAdm ? '#831843' : isSys ? '#64748B' : '#1D4ED8',
                                  letterSpacing: '0.4px',
                                }}
                              >
                                {isAdm
                                  ? 'BOSTROBILASH SUPPORT'
                                  : isSys
                                  ? 'SYSTEM AUTOMATION'
                                  : 'CUSTOMER'}
                              </div>
                              <div style={{ wordBreak: 'break-word' }}>{m.messageText}</div>
                            </div>
                            <span
                              className="mt-1 px-1 text-secondary"
                              style={{
                                fontSize: 11,
                                textAlign: isAdm ? 'right' : 'left',
                              }}
                            >
                              {new Date(m.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Predefined FAQ Pills Bar */}
                  {faqs.length > 0 && (
                    <div
                      className="px-3 py-2 border-top d-flex gap-2 overflow-auto bg-light"
                      style={{ whiteSpace: 'nowrap' }}
                    >
                      <span className="small text-secondary align-self-center fw-bold" style={{ fontSize: 12 }}>
                        Quick Replies:
                      </span>
                      {faqs.slice(0, 6).map((f) => (
                        <button
                          key={f._id}
                          type="button"
                          className="btn btn-sm btn-outline-secondary text-truncate"
                          style={{ fontSize: 12, maxWidth: 160 }}
                          title={f.answerEn || f.answerBn}
                          onClick={() => handleInsertFaq(f)}
                        >
                          {f.questionEn || f.questionBn}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Reply Input Bar */}
                  <div className="p-3 border-top d-flex gap-2 bg-white">
                    <textarea
                      className="form-control"
                      rows={2}
                      placeholder="Type reply to customer..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendReply();
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="btn btn-burgundy d-flex align-items-center justify-content-center px-4"
                      disabled={!replyText.trim() || isSending}
                      onClick={handleSendReply}
                      style={{ height: 'auto', minHeight: '60px' }}
                    >
                      <Send size={18} />
                      <span className="ms-2 d-none d-sm-inline">Send Reply</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="d-flex flex-column align-items-center justify-content-center h-100 text-secondary py-5">
                  <MessageSquare size={48} className="mb-2 text-muted" />
                  <span className="fw-medium">Select a conversation from the left to view messages</span>
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Customer & Session Meta */}
          <div className="col-12 col-md-3 col-lg-3 d-flex flex-column h-100">
            <div className="bb-admin-card h-100 p-4">
              <h2 className="h6 fw-bold mb-3 border-bottom pb-2 text-dark">
                Customer Information
              </h2>

              {selectedConv ? (
                <div className="d-flex flex-column gap-3 small">
                  <div>
                    <span className="text-secondary d-block fw-bold mb-1">Customer Name:</span>
                    <strong className="text-dark fs-6">{selectedConv.customerName || 'Guest Customer'}</strong>
                  </div>
                  <div>
                    <span className="text-secondary d-block fw-bold mb-1">Phone Number:</span>
                    <strong className="text-dark">{selectedConv.customerPhone || 'Not provided'}</strong>
                  </div>
                  <div>
                    <span className="text-secondary d-block fw-bold mb-1">Language:</span>
                    <span className="badge bg-light text-dark border">
                      {selectedConv.language === 'en' ? 'English' : 'Bengali'}
                    </span>
                  </div>
                  <div>
                    <span className="text-secondary d-block fw-bold mb-1">Status:</span>
                    <span className={`bb-status-badge ${selectedConv.status === 'active' ? 'status-active' : selectedConv.status === 'waiting' ? 'status-unpaid' : 'status-inactive'}`}>
                      {selectedConv.status}
                    </span>
                  </div>
                  <div>
                    <span className="text-secondary d-block fw-bold mb-1">Session Started:</span>
                    <span className="text-dark">{new Date(selectedConv.createdAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                  </div>
                  <div>
                    <span className="text-secondary d-block fw-bold mb-1">Session ID:</span>
                    <span className="font-monospace text-secondary text-truncate d-block" style={{ maxWidth: 200, fontSize: 11 }}>
                      {selectedConv.guestSessionHash}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="small text-secondary">Select a chat to inspect guest details.</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FAQ MANAGER */}
      {activeTab === 'faqs' && (
        <div className="bb-admin-card p-4">
          <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
            <div>
              <h2 className="h5 fw-bold m-0 text-dark">FAQ Quick Replies & Automation Rules</h2>
              <p className="text-secondary small mb-0">Predefined answers automatically served to storefront visitors</p>
            </div>
            <button
              type="button"
              className="bb-btn-primary d-flex align-items-center gap-2"
              onClick={() => {
                setEditingFaq(null);
                setFaqForm({
                  questionBn: '',
                  questionEn: '',
                  answerBn: '',
                  answerEn: '',
                  keywords: '',
                  category: 'general',
                  priority: 0,
                  displayOrder: faqs.length + 1,
                  pageLink: '',
                  isActive: true,
                  showAsQuickReply: true,
                });
                setFaqModalOpen(true);
              }}
              style={{ height: '44px' }}
            >
              <Plus size={18} />
              <span>Add New FAQ</span>
            </button>
          </div>

          <div className="table-responsive">
            <table className="table align-middle bb-admin-table table-hover mb-0">
              <thead>
                <tr>
                  <th style={{ width: 60 }} className="text-center">Order</th>
                  <th>Question (Bengali & English)</th>
                  <th>Answer Summary</th>
                  <th>Keywords</th>
                  <th>Category</th>
                  <th className="text-center">Quick Reply</th>
                  <th className="text-center">Active</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {faqs.map((f) => (
                  <tr key={f._id}>
                    <td className="text-center fw-bold">{f.displayOrder}</td>
                    <td>
                      <div className="fw-bold text-dark">{f.questionBn}</div>
                      <div className="text-secondary small">{f.questionEn}</div>
                    </td>
                    <td>
                      <div className="text-truncate text-secondary" style={{ maxWidth: 240 }}>
                        {f.answerEn || f.answerBn}
                      </div>
                    </td>
                    <td>
                      <span className="text-truncate d-block font-monospace small text-secondary" style={{ maxWidth: 160 }}>
                        {f.keywords?.join(', ')}
                      </span>
                    </td>
                    <td>
                      <span className="badge bg-light text-dark border text-capitalize">{f.category}</span>
                    </td>
                    <td className="text-center">
                      <span className={`badge ${f.showAsQuickReply ? 'bg-success-subtle text-success' : 'bg-light text-secondary border'}`}>
                        {f.showAsQuickReply ? 'Yes' : 'No'}
                      </span>
                    </td>
                    <td className="text-center">
                      <StatusLabel status={f.isActive} />
                    </td>
                    <td className="text-center">
                      <div className="d-flex justify-content-center gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary p-1 px-2"
                          onClick={() => {
                            setEditingFaq(f);
                            setFaqForm({
                              ...f,
                              keywords: f.keywords?.join(', ') || '',
                            });
                            setFaqModalOpen(true);
                          }}
                          title="Edit FAQ"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger p-1 px-2"
                          onClick={() => handleDeleteFaq(f._id)}
                          title="Delete FAQ"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* FAQ Edit/Create Modal */}
      {faqModalOpen && (
        <div
          className="modal d-block"
          style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1060 }}
        >
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content rounded-3 border-0 shadow">
              <form onSubmit={handleSaveFaq}>
                <div className="modal-header border-bottom">
                  <h5 className="modal-title fw-bold" style={{ color: 'var(--admin-text-main, #1F2937)' }}>
                    {editingFaq ? 'Edit FAQ Item' : 'Create New FAQ Item'}
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={() => setFaqModalOpen(false)}
                  />
                </div>
                <div className="modal-body p-4 d-flex flex-column gap-3">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label small fw-bold text-secondary">Question (Bengali) *</label>
                      <input
                        type="text"
                        className="form-control"
                        required
                        value={faqForm.questionBn}
                        onChange={(e) => setFaqForm({ ...faqForm, questionBn: e.target.value })}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-bold text-secondary">Question (English) *</label>
                      <input
                        type="text"
                        className="form-control"
                        required
                        value={faqForm.questionEn}
                        onChange={(e) => setFaqForm({ ...faqForm, questionEn: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label small fw-bold text-secondary">Answer (Bengali) *</label>
                      <textarea
                        className="form-control"
                        rows={3}
                        required
                        value={faqForm.answerBn}
                        onChange={(e) => setFaqForm({ ...faqForm, answerBn: e.target.value })}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-bold text-secondary">Answer (English) *</label>
                      <textarea
                        className="form-control"
                        rows={3}
                        required
                        value={faqForm.answerEn}
                        onChange={(e) => setFaqForm({ ...faqForm, answerEn: e.target.value })}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="form-label small fw-bold text-secondary">
                      Keywords (comma separated, e.g. order, delivery, cost, return):
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      value={faqForm.keywords}
                      onChange={(e) => setFaqForm({ ...faqForm, keywords: e.target.value })}
                    />
                  </div>

                  <div className="row g-3">
                    <div className="col-md-4">
                      <label className="form-label small fw-bold text-secondary">Category</label>
                      <select
                        className="form-select"
                        value={faqForm.category}
                        onChange={(e) => setFaqForm({ ...faqForm, category: e.target.value })}
                      >
                        <option value="general">General</option>
                        <option value="order">Order</option>
                        <option value="delivery">Delivery</option>
                        <option value="payment">Payment</option>
                        <option value="product">Product & Size</option>
                        <option value="return">Return Policy</option>
                      </select>
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-bold text-secondary">Display Order</label>
                      <input
                        type="number"
                        className="form-control"
                        value={faqForm.displayOrder}
                        onChange={(e) =>
                          setFaqForm({ ...faqForm, displayOrder: parseInt(e.target.value, 10) || 0 })
                        }
                      />
                    </div>
                    <div className="col-md-4">
                      <label className="form-label small fw-bold text-secondary">Related Page Link</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="/shop"
                        value={faqForm.pageLink}
                        onChange={(e) => setFaqForm({ ...faqForm, pageLink: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="d-flex gap-4 mt-2">
                    <div className="form-check form-switch">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        checked={faqForm.isActive}
                        onChange={(e) => setFaqForm({ ...faqForm, isActive: e.target.checked })}
                      />
                      <label className="form-check-label small fw-bold text-secondary">Active Status</label>
                    </div>
                    <div className="form-check form-switch">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        checked={faqForm.showAsQuickReply}
                        onChange={(e) =>
                          setFaqForm({ ...faqForm, showAsQuickReply: e.target.checked })
                        }
                      />
                      <label className="form-check-label small fw-bold text-secondary">
                        Display as Quick Reply Button
                      </label>
                    </div>
                  </div>
                </div>
                <div className="modal-footer border-top bg-light">
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => setFaqModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bb-btn-primary px-4"
                  >
                    Save FAQ
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SETTINGS */}
      {activeTab === 'settings' && settings && (
        <div className="bb-admin-card p-4" style={{ maxWidth: 840 }}>
          <h2 className="h5 fw-bold mb-3 pb-2 border-bottom text-dark">
            Support Chat Configuration & Greetings
          </h2>

          <form onSubmit={handleSaveSettings} className="d-flex flex-column gap-3">
            <div className="d-flex gap-4 p-3 bg-light rounded-3 border">
              <div className="form-check form-switch">
                <input
                  className="form-check-input"
                  type="checkbox"
                  checked={settings.chatbotEnabled}
                  onChange={(e) =>
                    setSettings({ ...settings, chatbotEnabled: e.target.checked })
                  }
                />
                <label className="form-check-label fw-bold text-dark">Chatbot Automated Replies</label>
              </div>

              <div className="form-check form-switch">
                <input
                  className="form-check-input"
                  type="checkbox"
                  checked={settings.humanSupportEnabled}
                  onChange={(e) =>
                    setSettings({ ...settings, humanSupportEnabled: e.target.checked })
                  }
                />
                <label className="form-check-label fw-bold text-dark">Human Agent Support</label>
              </div>

              <div className="form-check form-switch">
                <input
                  className="form-check-input"
                  type="checkbox"
                  checked={settings.supportAvailable}
                  onChange={(e) =>
                    setSettings({ ...settings, supportAvailable: e.target.checked })
                  }
                />
                <label className="form-check-label fw-bold text-dark">Agent Online Status</label>
              </div>
            </div>

            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label small fw-bold text-secondary">Welcome Greeting (Bengali)</label>
                <textarea
                  className="form-control"
                  rows={2}
                  value={settings.welcomeMessageBn}
                  onChange={(e) =>
                    setSettings({ ...settings, welcomeMessageBn: e.target.value })
                  }
                />
              </div>
              <div className="col-md-6">
                <label className="form-label small fw-bold text-secondary">Welcome Greeting (English)</label>
                <textarea
                  className="form-control"
                  rows={2}
                  value={settings.welcomeMessageEn}
                  onChange={(e) =>
                    setSettings({ ...settings, welcomeMessageEn: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label small fw-bold text-secondary">Offline Notice (Bengali)</label>
                <textarea
                  className="form-control"
                  rows={2}
                  value={settings.offlineMessageBn}
                  onChange={(e) =>
                    setSettings({ ...settings, offlineMessageBn: e.target.value })
                  }
                />
              </div>
              <div className="col-md-6">
                <label className="form-label small fw-bold text-secondary">Offline Notice (English)</label>
                <textarea
                  className="form-control"
                  rows={2}
                  value={settings.offlineMessageEn}
                  onChange={(e) =>
                    setSettings({ ...settings, offlineMessageEn: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label small fw-bold text-secondary">WhatsApp Support Number</label>
                <input
                  type="text"
                  className="form-control"
                  value={settings.whatsappNumber}
                  onChange={(e) =>
                    setSettings({ ...settings, whatsappNumber: e.target.value })
                  }
                />
              </div>
              <div className="col-md-6">
                <label className="form-label small fw-bold text-secondary">WhatsApp Direct URL</label>
                <input
                  type="text"
                  className="form-control"
                  value={settings.whatsappUrl}
                  onChange={(e) =>
                    setSettings({ ...settings, whatsappUrl: e.target.value })
                  }
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="bb-btn-primary px-4"
                style={{ height: '46px' }}
              >
                Save Settings
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
