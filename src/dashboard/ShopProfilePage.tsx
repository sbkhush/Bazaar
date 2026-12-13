import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  LifeBuoy,
  Send,
  AlertCircle,
  Mail,
  Phone,
  Trash2,
  MailOpen,
  MessageSquare,
} from 'lucide-react';
import { useDashboard } from './DashboardContext';
import { useAuth } from '../context/AuthContext';
import {
  subscribeShopContactMessages,
  updateShopContactMessageStatus,
  deleteShopContactMessage,
  getShopActivityLogs,
} from '../services/tenantService';
import {
  createSupportTicket,
  getShopSupportTickets,
} from '../services/platformService';
import { ContactMessage, ActivityLog, SupportTicket } from '../types';
import { useToast } from '../components/common/Toast';

type InquiryFilter = 'all' | 'unread' | 'read' | 'resolved';

function isMessageUnread(msg: ContactMessage): boolean {
  if (typeof msg.isRead === 'boolean' && (msg.status === 'unread' || msg.status === 'new')) {
    return !msg.isRead;
  }
  return msg.status === 'unread' || msg.status === 'new';
}

export const ShopProfilePage: React.FC = () => {
  const { shopId, shop, userRole, isReadOnly } = useDashboard();
  const { currentUser, resetPassword } = useAuth();
  const { showToast } = useToast();

  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [inquiryFilter, setInquiryFilter] = useState<InquiryFilter>('all');
  const [updatingMsgId, setUpdatingMsgId] = useState<string | null>(null);
  const [confirmDeleteMsg, setConfirmDeleteMsg] = useState<ContactMessage | null>(null);
  const [deletingMsg, setDeletingMsg] = useState(false);

  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [resetSent, setResetSent] = useState(false);

  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketCategory, setTicketCategory] = useState<SupportTicket['category']>('technical');
  const [ticketMessage, setTicketMessage] = useState('');
  const [submittingTicket, setSubmittingTicket] = useState(false);
  const [ticketNotice, setTicketNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = async () => {
    if (!shopId) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const [lgs, tks] = await Promise.all([
        getShopActivityLogs(shopId),
        getShopSupportTickets(shopId).catch(() => []),
      ]);
      setLogs(lgs);
      setTickets(tks);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not load profile data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [shopId]);

  useEffect(() => {
    if (!shopId) {
      setMessages([]);
      return;
    }
    const unsub = subscribeShopContactMessages(shopId, setMessages, (err) => {
      console.warn('Could not subscribe to customer inquiries:', err);
    });
    return () => {
      unsub();
    };
  }, [shopId]);

  const handlePasswordReset = async () => {
    if (!currentUser?.email) return;
    setErrorMsg(null);
    try {
      await resetPassword(currentUser.email);
      setResetSent(true);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not send password reset email.');
    }
  };

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly || !ticketSubject.trim() || !ticketMessage.trim()) return;
    setSubmittingTicket(true);
    setTicketNotice(null);
    setErrorMsg(null);
    try {
      await createSupportTicket({
        shopId,
        shopName: shop?.name || shopId,
        userId: currentUser?.uid || shop?.ownerId || 'owner',
        userEmail: currentUser?.email || shop?.ownerEmail || '',
        subject: ticketSubject.trim(),
        category: ticketCategory,
        priority: 'medium',
        message: ticketMessage.trim(),
      });
      setTicketSubject('');
      setTicketMessage('');
      setTicketNotice('Support ticket sent to SB Khush Platform Administration.');
      await loadData();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to submit support ticket.');
    } finally {
      setSubmittingTicket(false);
    }
  };

  const handleStatusChange = async (msgId: string, nextStatus: 'unread' | 'read' | 'resolved') => {
    if (isReadOnly || updatingMsgId) return;
    setUpdatingMsgId(msgId);
    setErrorMsg(null);
    try {
      await updateShopContactMessageStatus(shopId, msgId, nextStatus);
      showToast(
        nextStatus === 'unread'
          ? 'Inquiry marked unread.'
          : nextStatus === 'read'
          ? 'Inquiry marked read.'
          : 'Inquiry marked resolved.',
        'success'
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not update inquiry status.');
    } finally {
      setUpdatingMsgId(null);
    }
  };

  const handleConfirmDeleteMessage = async () => {
    if (!confirmDeleteMsg || isReadOnly || deletingMsg) return;
    setDeletingMsg(true);
    setErrorMsg(null);
    try {
      await deleteShopContactMessage(shopId, confirmDeleteMsg.id);
      setConfirmDeleteMsg(null);
      showToast('Customer inquiry deleted.', 'success');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not delete inquiry.');
    } finally {
      setDeletingMsg(false);
    }
  };

  const unreadCount = messages.filter(isMessageUnread).length;
  const filteredMessages = messages.filter((m) => {
    if (inquiryFilter === 'all') return true;
    if (inquiryFilter === 'unread') return isMessageUnread(m);
    if (inquiryFilter === 'read') return m.status === 'read';
    return m.status === 'resolved';
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-slate-900">Owner Profile, Support &amp; Activity</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Manage your security credentials, contact platform support, respond to customer inquiries, and audit recent actions.
        </p>
      </div>

      {errorMsg && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" /> {errorMsg}
        </div>
      )}

      {/* Account Info */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
        <div className="space-y-1 min-w-0">
          <p className="text-sm font-extrabold text-slate-900 break-words">
            {currentUser?.displayName || shop?.ownerName}
          </p>
          <p className="text-slate-600 break-all">{currentUser?.email}</p>
          <p className="text-slate-500 uppercase font-bold text-[11px] break-words">
            Role: {userRole.replace('_', ' ')} · Store: {shop?.name}
          </p>
        </div>
        {!isReadOnly && (
          <div className="flex flex-col items-start sm:items-end gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handlePasswordReset}
              className="px-4 py-2 border border-slate-300 rounded-xl font-semibold hover:bg-slate-50"
            >
              Send Password Reset Email
            </button>
            {resetSent && (
              <span className="text-emerald-700 font-semibold">Reset instructions emailed!</span>
            )}
          </div>
        )}
      </div>

      {/* Submit Support Ticket to Platform Owner */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 text-xs">
        <div className="flex items-center gap-2">
          <LifeBuoy className="w-4 h-4 text-[#065F46]" />
          <h3 className="text-sm font-extrabold text-slate-900">
            Platform Support Desk ({tickets.length} tickets)
          </h3>
        </div>

        {ticketNotice && (
          <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg font-semibold">
            {ticketNotice}
          </div>
        )}

        {!isReadOnly && (
          <form onSubmit={handleSubmitTicket} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={ticketSubject}
              onChange={(e) => setTicketSubject(e.target.value)}
              placeholder="Ticket subject (e.g. Plan upgrade inquiry)"
              className="sm:col-span-2 px-3 py-2 border border-slate-200 rounded-lg"
            />
            <select
              value={ticketCategory}
              onChange={(e) => setTicketCategory(e.target.value as SupportTicket['category'])}
              className="px-3 py-2 border border-slate-200 rounded-lg bg-white"
            >
              <option value="billing">Billing / Plan Upgrade</option>
              <option value="technical">Technical Support</option>
              <option value="onboarding">Store Onboarding</option>
              <option value="other">General Question</option>
            </select>
            <textarea
              rows={2}
              required
              value={ticketMessage}
              onChange={(e) => setTicketMessage(e.target.value)}
              placeholder="Describe how our team can help your store..."
              className="sm:col-span-3 px-3 py-2 border border-slate-200 rounded-lg"
            />
            <div className="sm:col-span-3 flex justify-end">
              <button
                type="submit"
                disabled={submittingTicket}
                className="px-4 py-2 bg-[#065F46] hover:bg-emerald-900 text-white rounded-xl font-bold flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                {submittingTicket ? 'Submitting...' : 'Submit Support Ticket'}
              </button>
            </div>
          </form>
        )}

        {tickets.length > 0 && (
          <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2">
            {tickets.map((t) => (
              <div key={t.id} className="py-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 break-words">{t.subject}</span>
                  <span
                    className={`uppercase font-bold text-[10px] shrink-0 ${
                      t.status === 'resolved'
                        ? 'text-emerald-700'
                        : t.status === 'in_progress'
                        ? 'text-blue-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {t.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-slate-600 break-words">{t.message}</p>
                {t.adminReply && (
                  <div className="mt-1.5 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 break-words">
                    <strong>Platform Reply:</strong> {t.adminReply}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <div className="py-12 flex justify-center text-xs text-slate-500 gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-[#065F46]" /> Loading inbox &amp; logs...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Live Customer Contact Inquiries */}
          <div id="inquiries" className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-[#065F46]" />
                <h3 className="text-sm font-extrabold text-slate-900">
                  Customer Inquiries ({messages.length})
                </h3>
              </div>
              {unreadCount > 0 && (
                <span className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md tabular-nums">
                  {unreadCount} unread
                </span>
              )}
            </div>

            {messages.length > 0 && (
              <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-lg w-fit">
                {(['all', 'unread', 'read', 'resolved'] as InquiryFilter[]).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setInquiryFilter(tab)}
                    className={`px-2.5 py-1 text-[11px] font-semibold rounded-md capitalize transition ${
                      inquiryFilter === tab
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            )}

            {filteredMessages.length === 0 ? (
              <p className="text-slate-500 py-8 text-center">
                {messages.length === 0
                  ? 'No customer contact inquiries yet.'
                  : `No ${inquiryFilter} inquiries found.`}
              </p>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto pr-1">
                {filteredMessages.map((m) => {
                  const unread = isMessageUnread(m);
                  const busy = updatingMsgId === m.id;
                  return (
                    <div
                      key={m.id}
                      className={`py-3.5 space-y-2 ${unread ? 'bg-emerald-50/30 -mx-2 px-2 rounded-lg' : ''}`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            {unread && <span className="w-2 h-2 rounded-full bg-[#065F46] shrink-0" />}
                            <span className="font-bold text-slate-900 break-words [overflow-wrap:anywhere]">
                              {m.name}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
                            <a
                              href={`mailto:${m.email}`}
                              className="inline-flex items-center gap-1 hover:text-[#065F46] break-all"
                            >
                              <Mail className="w-3 h-3 shrink-0" /> {m.email}
                            </a>
                            {m.phone && (
                              <a
                                href={`tel:${m.phone}`}
                                className="inline-flex items-center gap-1 hover:text-[#065F46] tabular-nums"
                              >
                                <Phone className="w-3 h-3 shrink-0" /> {m.phone}
                              </a>
                            )}
                          </div>
                        </div>
                        <div className="text-right shrink-0 space-y-0.5">
                          <span
                            className={`block uppercase font-bold text-[10px] ${
                              m.status === 'resolved'
                                ? 'text-emerald-700'
                                : unread
                                ? 'text-amber-700'
                                : 'text-slate-500'
                            }`}
                          >
                            {unread ? 'Unread' : m.status}
                          </span>
                          <span className="block text-[10px] text-slate-400 tabular-nums">
                            {new Date(m.createdAt).toLocaleString()}
                          </span>
                        </div>
                      </div>

                      {m.subject && (
                        <p className="font-semibold text-slate-800 break-words [overflow-wrap:anywhere]">
                          Subject: {m.subject}
                        </p>
                      )}
                      <p className="text-slate-600 leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                        {m.message}
                      </p>

                      {!isReadOnly && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {unread ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleStatusChange(m.id, 'read')}
                              className="text-[11px] font-bold text-[#065F46] hover:underline inline-flex items-center gap-1 disabled:opacity-50"
                            >
                              <MailOpen className="w-3 h-3" /> Mark Read
                            </button>
                          ) : m.status !== 'resolved' ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleStatusChange(m.id, 'unread')}
                              className="text-[11px] font-semibold text-slate-600 hover:underline inline-flex items-center gap-1 disabled:opacity-50"
                            >
                              <Mail className="w-3 h-3" /> Mark Unread
                            </button>
                          ) : null}

                          {m.status !== 'resolved' && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleStatusChange(m.id, 'resolved')}
                              className="text-[11px] font-bold text-emerald-700 hover:underline inline-flex items-center gap-1 disabled:opacity-50"
                            >
                              <CheckCircle2 className="w-3 h-3" /> Mark Resolved
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setConfirmDeleteMsg(m)}
                            className="text-[11px] font-semibold text-rose-600 hover:underline inline-flex items-center gap-1 ml-auto disabled:opacity-50"
                          >
                            <Trash2 className="w-3 h-3" /> Delete
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Activity Logs */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 text-xs">
            <h3 className="text-sm font-extrabold text-slate-900">Shop Activity Audit Trail</h3>
            {logs.length === 0 ? (
              <p className="text-slate-500 py-6 text-center">No actions recorded yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[460px] overflow-y-auto">
                {logs.map((l) => (
                  <div key={l.id} className="py-2.5 flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-slate-900 break-words">{l.action}</p>
                      <p className="text-[11px] text-slate-600 break-words [overflow-wrap:anywhere]">
                        {l.details}
                      </p>
                      <p className="text-[10px] text-slate-400 break-all">{l.actorEmail}</p>
                    </div>
                    <span className="text-[10px] text-slate-400 whitespace-nowrap tabular-nums shrink-0">
                      {new Date(l.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {confirmDeleteMsg && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-sm w-full p-6 space-y-4">
            <h3 className="text-base font-extrabold text-slate-900">Delete Customer Inquiry?</h3>
            <p className="text-xs text-slate-600 break-words">
              Remove inquiry from <strong>{confirmDeleteMsg.name}</strong> ({confirmDeleteMsg.email})? This action
              cannot be undone.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deletingMsg}
                onClick={() => setConfirmDeleteMsg(null)}
                className="px-4 py-2 border border-slate-200 rounded-lg text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingMsg}
                onClick={handleConfirmDeleteMessage}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5"
              >
                {deletingMsg && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Delete Inquiry
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
