import { addDays, format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { DIFFICULTY_LEVELS, REVIEW_INTERVALS } from './types';

export type Difficulty = 'easy' | 'medium' | 'hard';

/** Ebbinghaus-style estimated retention after `days`, stronger with each completed review. */
export const calculateRetention = (days: number, reviewCount: number) => {
  const strength = 1 + reviewCount * 0.5;
  return Math.round(Math.exp(-days / (strength * 15)) * 100);
};

/** The 8 review dates for a lesson; harder lessons come back sooner. */
export const calculateReviewDates = (firstStudyDate: Date, difficulty: Difficulty) => {
  const multiplier = DIFFICULTY_LEVELS.find((d) => d.value === difficulty)?.multiplier || 1;
  return REVIEW_INTERVALS.map((days, index) => ({
    reviewNumber: index + 1,
    scheduledDate: addDays(firstStudyDate, Math.round(days * multiplier)),
    estimatedRetention: calculateRetention(days, index),
  }));
};

/** Puts a lesson on the signed-in user's spaced-repetition schedule (/spaced-repetition), starting today. */
export async function scheduleLessonReview(subject: string, lessonName: string, difficulty: Difficulty) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('سجّل الدخول أولاً');
  const today = new Date();
  const lessonId = crypto.randomUUID();
  const { error: lessonError } = await supabase.from('spaced_lessons').insert({
    id: lessonId,
    user_id: user.id,
    subject_name: subject,
    lesson_name: lessonName.slice(0, 200),
    first_study_date: format(today, 'yyyy-MM-dd'),
    study_duration: 30,
    difficulty,
  });
  if (lessonError) throw new Error(lessonError.message);
  const { error: reviewsError } = await supabase.from('spaced_reviews').insert(
    calculateReviewDates(today, difficulty).map((r) => ({
      lesson_id: lessonId,
      user_id: user.id,
      review_number: r.reviewNumber,
      scheduled_date: format(r.scheduledDate, 'yyyy-MM-dd'),
      memory_retention: r.estimatedRetention,
    })),
  );
  if (reviewsError) throw new Error(reviewsError.message);
  return calculateReviewDates(today, difficulty)[0].scheduledDate;
}
