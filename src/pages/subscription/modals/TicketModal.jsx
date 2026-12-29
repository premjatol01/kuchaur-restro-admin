import { useState, useEffect } from "react";
import { Send } from "lucide-react";
import { toast } from "sonner";
import { useSubscriptionStore } from "../../../store/subscriptionStore";
import Modal from "../../../components/ui/Modal";
import Button from "../../../components/ui/Button";
import Input from "../../../components/ui/Input";
import Textarea from "../../../components/ui/Textarea";

const SUBJECT_MAX = 120;
const MESSAGE_MAX = 1000;

export default function TicketModal({ isOpen, onClose }) {
  const { createTicket, submitting, pendingPayment } = useSubscriptionStore();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [touched, setTouched] = useState({ subject: false, message: false });
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setSubject(pendingPayment ? "Update on Payment Verification" : "Subscription Inquiry");
      setMessage("");
      setTouched({ subject: false, message: false });
      setError("");
    }
  }, [isOpen, pendingPayment]);

  const validateFields = () => {
    const errs = {};
    const trimmedSubj = subject.trim();
    if (!trimmedSubj) {
      errs.subject = subject.length > 0 ? "Subject cannot contain only spaces." : "Subject is required.";
    } else if (trimmedSubj.length < 3) {
      errs.subject = "Subject must be at least 3 characters.";
    } else if (subject.length > SUBJECT_MAX) {
      errs.subject = `Subject cannot exceed ${SUBJECT_MAX} characters.`;
    }

    const trimmedMsg = message.trim();
    if (!trimmedMsg) {
      errs.message = message.length > 0 ? "Message cannot contain only spaces." : "Please write your message or note.";
    } else if (trimmedMsg.length < 5) {
      errs.message = `Message must be at least 5 characters (${trimmedMsg.length}/5).`;
    } else if (message.length > MESSAGE_MAX) {
      errs.message = `Message cannot exceed ${MESSAGE_MAX} characters.`;
    }
    return errs;
  };

  const liveErrors = validateFields();
  const subjectError = touched.subject ? liveErrors.subject : "";
  const messageError = touched.message ? liveErrors.message : "";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ subject: true, message: true });
    const errs = validateFields();
    const firstErr = errs.subject || errs.message;
    if (firstErr) {
      setError(firstErr);
      return;
    }
    setError("");

    try {
      await createTicket({
        subject: subject.trim(),
        message: message.trim(),
        paymentRequestId: pendingPayment?._id || pendingPayment?.id || null,
      });
      toast.success("Support ticket submitted! Super admin will reply to your note.");
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || "Failed to submit ticket");
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Raise Support Ticket / Note" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs text-secondary">
          Need an update on your payment confirmation, plan upgrade, or have a question about your subscription? Send a note to the super admin team here.
        </p>

        <Input
          label="Subject"
          required
          maxLength={SUBJECT_MAX}
          showCount
          placeholder="e.g., Update on payment verification"
          value={subject}
          onChange={(e) => {
            setTouched((prev) => ({ ...prev, subject: true }));
            setSubject(e.target.value.slice(0, SUBJECT_MAX));
          }}
          onBlur={() => setTouched((prev) => ({ ...prev, subject: true }))}
          error={subjectError}
        />

        <Textarea
          label="Message / Note"
          required
          rows={4}
          maxLength={MESSAGE_MAX}
          placeholder="Type your message, query, or note here..."
          value={message}
          onChange={(e) => {
            setTouched((prev) => ({ ...prev, message: true }));
            setMessage(e.target.value.slice(0, MESSAGE_MAX));
          }}
          onBlur={() => setTouched((prev) => ({ ...prev, message: true }))}
          error={messageError}
        />

        {error && !subjectError && !messageError && <p className="text-xs text-red-500">{error}</p>}

        <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-3 border-t border-theme-faded">
          <Button type="button" variant="secondary" className="w-full sm:flex-1 whitespace-nowrap" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" className="w-full sm:flex-1 whitespace-nowrap" loading={submitting} disabled={submitting}>
            <Send size={14} /> Send Ticket
          </Button>
        </div>
      </form>
    </Modal>
  );
}
