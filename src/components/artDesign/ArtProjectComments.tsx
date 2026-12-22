import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, MessageCircle, Send, Trash2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ar } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { formatCompactCount } from './ArtTextFormat';

const MAX_COMMENT_LENGTH = 500;
const MIN_COMMENT_LENGTH = 2;

interface CommentItem {
  id: string;
  user_id: string;
  username: string;
  comment: string;
  created_at: string;
}

interface ArtProjectCommentsProps {
  projectId: string;
}

const ArtProjectComments: React.FC<ArtProjectCommentsProps> = ({ projectId }) => {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [newComment, setNewComment] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const fetchComments = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('art_project_comments')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setComments(data || []);
    } catch {
      toast.error('تعذّر تحميل التعليقات حاليا.');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    let active = true;
    void fetchComments();

    const loadUser = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (active) setCurrentUserId(user?.id || null);
      } catch {
        if (active) setCurrentUserId(null);
      }
    };
    void loadUser();

    return () => {
      active = false;
    };
  }, [fetchComments]);

  const handleSubmitComment = async () => {
    const trimmed = newComment.trim();
    if (trimmed.length < MIN_COMMENT_LENGTH) {
      setValidationError('اكتب تعليقا لا يقل عن حرفين.');
      return;
    }
    if (trimmed.length > MAX_COMMENT_LENGTH) {
      setValidationError(`الحد الأقصى للتعليق هو ${MAX_COMMENT_LENGTH} حرفا.`);
      return;
    }

    setValidationError(null);
    setSubmitting(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        toast.error('يجب تسجيل الدخول أولا لإضافة تعليق.');
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('username')
        .eq('id', user.id)
        .single();

      const { error } = await supabase.from('art_project_comments').insert({
        project_id: projectId,
        user_id: user.id,
        username: profile?.username || 'مستخدم',
        comment: trimmed,
      });

      if (error) throw error;

      toast.success('تمت إضافة تعليقك بنجاح.');
      setNewComment('');
      await fetchComments();
    } catch {
      toast.error('تعذّر إضافة التعليق. أعد المحاولة بعد قليل.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    setDeletingId(commentId);
    try {
      const { error } = await supabase
        .from('art_project_comments')
        .delete()
        .eq('id', commentId);

      if (error) throw error;

      toast.success('تم حذف التعليق.');
      setConfirmDeleteId(null);
      await fetchComments();
    } catch {
      toast.error('تعذّر حذف التعليق.');
    } finally {
      setDeletingId(null);
    }
  };

  const remaining = MAX_COMMENT_LENGTH - newComment.length;

  return (
    <div className="space-y-5" dir="rtl">
      {/* Add comment form */}
      <div className="space-y-2 rounded-2xl border border-border bg-secondary/25 p-4">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={`project-comment-${projectId}`}
            className="text-xs font-black text-foreground"
          >
            أضف ملاحظة بناءة
          </label>
          <span
            className={`font-mono text-[11px] ${
              remaining < 40 ? 'font-bold text-warning' : 'text-muted-foreground'
            }`}
            dir="ltr"
          >
            {newComment.length} / {MAX_COMMENT_LENGTH}
          </span>
        </div>

        <Textarea
          id={`project-comment-${projectId}`}
          placeholder="اكتب رأيا لطيفا أو ملاحظة تساعد زميلك على تطوير عمله..."
          value={newComment}
          maxLength={MAX_COMMENT_LENGTH}
          disabled={submitting}
          onChange={(e) => {
            setNewComment(e.target.value);
            if (validationError) setValidationError(null);
          }}
          rows={3}
          className="min-h-[84px] resize-none rounded-xl bg-background text-sm"
        />

        {validationError && (
          <p role="alert" aria-live="polite" className="text-xs font-bold text-destructive">
            {validationError}
          </p>
        )}

        <div className="flex justify-end">
          <Button
            type="button"
            onClick={() => void handleSubmitComment()}
            disabled={submitting || newComment.trim().length < MIN_COMMENT_LENGTH}
            className="gap-2 rounded-xl text-xs font-bold"
          >
            {submitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>جار الإرسال...</span>
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5 rotate-180" aria-hidden="true" />
                <span>إرسال التعليق</span>
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Comments list */}
      <div className="space-y-3" aria-live="polite">
        <h3 className="flex items-center gap-2 text-sm font-black text-foreground">
          <MessageCircle className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>
            التعليقات (
            {formatCompactCount(
              comments.length,
              'تعليق',
              'تعليقان',
              'تعليقات',
              'تعليقا',
            )}
            )
          </span>
        </h3>

        {loading ? (
          <div className="space-y-2.5" aria-busy="true" aria-label="جار تحميل التعليقات">
            <Skeleton className="h-20 w-full rounded-2xl" />
            <Skeleton className="h-20 w-full rounded-2xl" />
          </div>
        ) : comments.length === 0 ? (
          <p className="rounded-2xl border border-border bg-background/60 py-8 text-center text-xs text-muted-foreground">
            لا توجد تعليقات بعد. كن أول من يكتب ملاحظة بناءة.
          </p>
        ) : (
          <div className="space-y-2.5">
            {comments.map((comment) => {
              const isOwn = currentUserId === comment.user_id;
              const confirming = confirmDeleteId === comment.id;
              const deleting = deletingId === comment.id;

              return (
                <div
                  key={comment.id}
                  className="space-y-2 rounded-2xl border border-border bg-secondary/25 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-black text-foreground">
                        {comment.username}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {formatDistanceToNow(new Date(comment.created_at), {
                          addSuffix: true,
                          locale: ar,
                        })}
                      </span>
                    </div>

                    {isOwn && !confirming && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label="حذف تعليقك"
                        onClick={() => setConfirmDeleteId(comment.id)}
                        className="h-7 rounded-lg px-2 text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    )}

                    {isOwn && confirming && (
                      <div className="flex items-center gap-1.5 rounded-lg border border-destructive/40 bg-destructive/10 px-2 py-0.5 text-[11px]">
                        <span className="font-bold text-destructive">حذف التعليق؟</span>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          disabled={deleting}
                          onClick={() => void handleDeleteComment(comment.id)}
                          className="h-6 rounded-md px-2 text-[11px]"
                        >
                          {deleting ? '...' : 'نعم'}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={deleting}
                          onClick={() => setConfirmDeleteId(null)}
                          className="h-6 rounded-md px-2 text-[11px]"
                        >
                          إلغاء
                        </Button>
                      </div>
                    )}
                  </div>

                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground/90">
                    {comment.comment}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default ArtProjectComments;
