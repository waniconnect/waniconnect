import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, MessageCircleHeart, Star } from 'lucide-react';
import { FEEDBACK_CATEGORIES, submitProductFeedback } from '../../services/feedbackService';

const shellBorder = 'border-[#E8DDD4] dark:border-border';
const surfaceCard = `bg-card border ${shellBorder}`;
const textHeading = 'text-[#4A0D1C] dark:text-foreground';
const textBody = 'text-[#3F2E24] dark:text-[#E8E0D6]';
const textMuted = 'text-[#8B7355] dark:text-muted-foreground';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const brandTint = 'bg-[#6B142812] dark:bg-[#E8D5A325]';
const PRIMARY_BTN_GRADIENT = 'linear-gradient(135deg, #6B1428 0%, #8B1A3A 100%)';

function FieldLabel({ children, htmlFor }) {
  return (
    <label htmlFor={htmlFor} className={`block text-sm font-semibold ${textHeading} mb-1.5`}>
      {children}
    </label>
  );
}

function HelpText({ children }) {
  return <p className={`text-sm ${textMuted} mt-1.5 leading-snug`}>{children}</p>;
}

/**
 * Product feedback form — Settings → Feedback (above About Us).
 * Collects rating, category, suggestions, and feature wishes for the startup team.
 */
export function FeedbackSection({ onSubmitted }) {
  const { t } = useTranslation();
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [category, setCategory] = useState('');
  const [whatWorksWell, setWhatWorksWell] = useState('');
  const [suggestions, setSuggestions] = useState('');
  const [featureWish, setFeatureWish] = useState('');
  const [wouldRecommend, setWouldRecommend] = useState('');
  const [contactOk, setContactOk] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const selectClass = `w-full min-h-[48px] rounded-2xl border ${shellBorder} bg-background px-4 text-base ${textBody} focus:outline-none focus:ring-2 focus:ring-[#6B1428]/30 dark:focus:ring-[#E8D5A3]/30`;
  const textareaClass = `w-full min-h-[110px] rounded-2xl border ${shellBorder} bg-background px-4 py-3 text-base ${textBody} resize-y focus:outline-none focus:ring-2 focus:ring-[#6B1428]/30 dark:focus:ring-[#E8D5A3]/30`;

  const displayRating = hoverRating || rating;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!rating) {
      setError(t('settings.feedback.errRating'));
      return;
    }
    if (!category) {
      setError(t('settings.feedback.errCategory'));
      return;
    }
    if (suggestions.trim().length < 10) {
      setError(t('settings.feedback.errSuggestions'));
      return;
    }

    setSubmitting(true);
    try {
      await submitProductFeedback({
        rating,
        category,
        whatWorksWell: whatWorksWell.trim() || undefined,
        suggestions: suggestions.trim(),
        featureWish: featureWish.trim() || undefined,
        wouldRecommend: wouldRecommend === '' ? undefined : wouldRecommend === 'yes',
        contactOk,
        appPath: typeof window !== 'undefined' ? window.location.pathname : undefined,
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
      });
      setDone(true);
      onSubmitted?.();
    } catch (err) {
      setError(err?.response?.data?.message || t('settings.feedback.submitFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className={`${surfaceCard} rounded-[24px] p-6 sm:p-8 text-center shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none`}>
        <div className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full ${brandTint}`}>
          <CheckCircle2 className={`h-7 w-7 ${textBrand}`} strokeWidth={2} />
        </div>
        <h2 className={`text-xl font-bold ${textHeading}`}>{t('settings.feedback.thankYou')}</h2>
        <p className={`mt-2 text-base ${textBody} leading-relaxed max-w-md mx-auto`}>
          {t('settings.feedback.successBody')}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className={`${surfaceCard} rounded-[24px] p-5 sm:p-6 shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none`}>
        <div className="flex items-start gap-3 mb-5">
          <div className={`w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 ${brandTint}`}>
            <MessageCircleHeart className={`w-5 h-5 ${textBrand}`} />
          </div>
          <div>
            <h2 className={`text-lg font-bold ${textHeading}`}>{t('settings.feedback.title')}</h2>
            <p className={`text-sm sm:text-base ${textMuted} mt-1 leading-snug`}>
              {t('settings.feedback.subtitle')}
            </p>
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <FieldLabel>{t('settings.feedback.ratingLabel')}</FieldLabel>
            <div
              className="flex items-center gap-1.5"
              role="radiogroup"
              aria-label={t('settings.feedback.ratingLabel')}
              onMouseLeave={() => setHoverRating(0)}
            >
              {[1, 2, 3, 4, 5].map((value) => {
                const active = value <= displayRating;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={rating === value}
                    aria-label={t('settings.feedback.ratingStar', { count: value })}
                    onMouseEnter={() => setHoverRating(value)}
                    onFocus={() => setHoverRating(value)}
                    onBlur={() => setHoverRating(0)}
                    onClick={() => setRating(value)}
                    className={`h-11 w-11 rounded-2xl inline-flex items-center justify-center transition-colors ${
                      active
                        ? 'text-[#F59E0B] bg-[#F59E0B15]'
                        : `${textMuted} hover:bg-[#6B142808] dark:hover:bg-muted`
                    }`}
                  >
                    <Star
                      className="h-6 w-6"
                      strokeWidth={1.75}
                      fill={active ? 'currentColor' : 'none'}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
            <HelpText>
              {rating
                ? t(`settings.feedback.ratingHint.${rating}`)
                : t('settings.feedback.ratingHelp')}
            </HelpText>
          </div>

          <div>
            <FieldLabel htmlFor="feedback-category">{t('settings.feedback.categoryLabel')}</FieldLabel>
            <select
              id="feedback-category"
              className={selectClass}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">{t('settings.feedback.categoryPlaceholder')}</option>
              {FEEDBACK_CATEGORIES.map((item) => (
                <option key={item.value} value={item.value}>
                  {t(`settings.feedback.categories.${item.value}`, { defaultValue: item.label })}
                </option>
              ))}
            </select>
          </div>

          <div>
            <FieldLabel htmlFor="feedback-works">{t('settings.feedback.worksLabel')}</FieldLabel>
            <textarea
              id="feedback-works"
              className={textareaClass}
              value={whatWorksWell}
              onChange={(e) => setWhatWorksWell(e.target.value.slice(0, 1000))}
              placeholder={t('settings.feedback.worksPlaceholder')}
              rows={3}
            />
            <HelpText>{t('settings.feedback.optional')}</HelpText>
          </div>

          <div>
            <FieldLabel htmlFor="feedback-suggestions">{t('settings.feedback.suggestionsLabel')}</FieldLabel>
            <textarea
              id="feedback-suggestions"
              className={`${textareaClass} min-h-[140px]`}
              value={suggestions}
              onChange={(e) => setSuggestions(e.target.value.slice(0, 2000))}
              placeholder={t('settings.feedback.suggestionsPlaceholder')}
              rows={5}
              required
            />
            <p className={`text-xs ${textMuted} mt-1.5 tabular-nums`}>
              {t('settings.feedback.charCount', { count: suggestions.length })}
            </p>
          </div>

          <div>
            <FieldLabel htmlFor="feedback-feature">{t('settings.feedback.featureLabel')}</FieldLabel>
            <textarea
              id="feedback-feature"
              className={textareaClass}
              value={featureWish}
              onChange={(e) => setFeatureWish(e.target.value.slice(0, 1000))}
              placeholder={t('settings.feedback.featurePlaceholder')}
              rows={3}
            />
            <HelpText>{t('settings.feedback.featureHelp')}</HelpText>
          </div>

          <div>
            <FieldLabel>{t('settings.feedback.recommendLabel')}</FieldLabel>
            <div className="grid grid-cols-3 gap-2">
              {[
                { value: 'yes', label: t('settings.feedback.recommendYes') },
                { value: 'no', label: t('settings.feedback.recommendNo') },
                { value: '', label: t('settings.feedback.recommendSkip') },
              ].map((option) => {
                const selected = wouldRecommend === option.value;
                return (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => setWouldRecommend(option.value)}
                    className={`min-h-[44px] rounded-2xl border text-sm font-semibold transition-colors ${
                      selected
                        ? 'border-[#6B1428] bg-[#6B142812] text-[#6B1428] dark:border-[#E8D5A3] dark:bg-[#E8D5A325] dark:text-[#E8D5A3]'
                        : `${shellBorder} ${textHeading} bg-background`
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={contactOk}
              onChange={(e) => setContactOk(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-[#E8DDD4] text-[#6B1428] focus:ring-[#6B1428]"
            />
            <span className={`text-sm ${textBody} leading-snug`}>
              {t('settings.feedback.contactOk')}
            </span>
          </label>
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] dark:bg-[#3a1f1f] dark:border-[#7f1d1d] px-4 py-3 text-sm text-[#B91C1C] dark:text-[#fca5a5]">
          {error}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="w-full min-h-[52px] rounded-2xl text-base font-semibold text-white disabled:opacity-60 shadow-[0_8px_22px_rgba(107,20,40,0.22)]"
        style={{ background: PRIMARY_BTN_GRADIENT }}
      >
        {submitting ? t('settings.feedback.sending') : t('settings.feedback.send')}
      </button>

      <p className={`text-center text-sm ${textMuted} leading-snug px-2`}>
        {t('settings.feedback.autoInclude')}
      </p>
    </form>
  );
}
