import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Camera,
  CheckCircle2,
  ImagePlus,
  Loader2,
  X,
} from 'lucide-react';
import {
  BUG_REPORT_CATEGORIES,
  BUG_REPORT_PAGE_AREAS,
  confirmBugReportPhoto,
  deleteBugReportPhoto,
  presignBugReportPhoto,
  submitBugReport,
} from '../../services/bugReportService';

const shellBorder = 'border-[#E8DDD4] dark:border-border';
const surfaceCard = `bg-card border ${shellBorder}`;
const textHeading = 'text-[#4A0D1C] dark:text-foreground';
const textBody = 'text-[#3F2E24] dark:text-[#E8E0D6]';
const textMuted = 'text-[#8B7355] dark:text-muted-foreground';
const textBrand = 'text-[#6B1428] dark:text-[#E8D5A3]';
const brandTint = 'bg-[#6B142812] dark:bg-[#E8D5A325]';
const PRIMARY_BTN_GRADIENT = 'linear-gradient(135deg, #6B1428 0%, #8B1A3A 100%)';

const MAX_PHOTOS = 4;
const MAX_MB = 5;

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
 * In-app bug report form — Settings → Help & Support → Report a problem.
 */
export function ReportProblemSection({ onSubmitted }) {
  const { t } = useTranslation();
  const fileInputRef = useRef(null);
  const [category, setCategory] = useState('');
  const [pageArea, setPageArea] = useState('');
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const selectClass = `w-full min-h-[48px] rounded-2xl border ${shellBorder} bg-background px-4 text-base ${textBody} focus:outline-none focus:ring-2 focus:ring-[#6B1428]/30 dark:focus:ring-[#E8D5A3]/30`;
  const textareaClass = `w-full min-h-[140px] rounded-2xl border ${shellBorder} bg-background px-4 py-3 text-base ${textBody} resize-y focus:outline-none focus:ring-2 focus:ring-[#6B1428]/30 dark:focus:ring-[#E8D5A3]/30`;

  const handlePickPhotos = async (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!files.length) return;

    const remaining = MAX_PHOTOS - photos.length;
    if (remaining <= 0) {
      setError(t('settings.report.maxPhotos', { count: MAX_PHOTOS }));
      return;
    }

    const nextFiles = files.slice(0, remaining);
    setError('');
    setUploading(true);

    try {
      const uploaded = [];
      for (const file of nextFiles) {
        if (!['image/jpeg', 'image/jpg', 'image/png'].includes(file.type)) {
          throw new Error(t('settings.report.jpgPngOnly'));
        }
        if (file.size > MAX_MB * 1024 * 1024) {
          throw new Error(t('settings.report.maxMb', { mb: MAX_MB }));
        }

        const { uploadUrl, storageKey, publicUrl } = await presignBugReportPhoto(
          file.type,
          file.size,
        );
        const putRes = await fetch(uploadUrl, {
          method: 'PUT',
          headers: { 'Content-Type': file.type },
          body: file,
        });
        if (!putRes.ok) {
          throw new Error(t('settings.report.uploadFailed'));
        }
        await confirmBugReportPhoto(storageKey);

        uploaded.push({
          storageKey,
          url: publicUrl,
          contentType: file.type,
          fileSizeBytes: file.size,
          previewUrl: URL.createObjectURL(file),
        });
      }
      setPhotos((prev) => [...prev, ...uploaded]);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || t('settings.report.photoUploadFailed'));
    } finally {
      setUploading(false);
    }
  };

  const removePhoto = async (index) => {
    const photo = photos[index];
    setPhotos((prev) => prev.filter((_, i) => i !== index));
    if (photo?.previewUrl) URL.revokeObjectURL(photo.previewUrl);
    if (photo?.storageKey) {
      try {
        await deleteBugReportPhoto(photo.storageKey);
      } catch {
        /* best-effort cleanup */
      }
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!category) {
      setError(t('settings.report.errCategory'));
      return;
    }
    if (!pageArea) {
      setError(t('settings.report.errPageArea'));
      return;
    }
    if (description.trim().length < 10) {
      setError(t('settings.report.errDescription'));
      return;
    }

    setSubmitting(true);
    try {
      await submitBugReport({
        category,
        pageArea,
        description: description.trim(),
        appPath: typeof window !== 'undefined' ? window.location.pathname : undefined,
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
        attachments: photos.map(({ storageKey, url, contentType, fileSizeBytes }) => ({
          storageKey,
          url,
          contentType,
          fileSizeBytes,
        })),
      });
      photos.forEach((p) => {
        if (p.previewUrl) URL.revokeObjectURL(p.previewUrl);
      });
      setDone(true);
      onSubmitted?.();
    } catch (err) {
      setError(err?.response?.data?.message || t('settings.report.submitFailed'));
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
        <h2 className={`text-xl font-bold ${textHeading}`}>{t('settings.report.thankYou')}</h2>
        <p className={`mt-2 text-base ${textBody} leading-relaxed max-w-md mx-auto`}>
          {t('settings.report.successBody')}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className={`${surfaceCard} rounded-[24px] p-5 sm:p-6 shadow-[0px_2px_12px_rgba(0,0,0,0.05)] dark:shadow-none`}>
        <div className="flex items-start gap-3 mb-5">
          <div className={`w-11 h-11 rounded-2xl flex items-center justify-center flex-shrink-0 ${brandTint}`}>
            <Camera className={`w-5 h-5 ${textBrand}`} />
          </div>
          <div>
            <h2 className={`text-lg font-bold ${textHeading}`}>{t('settings.report.title')}</h2>
            <p className={`text-sm sm:text-base ${textMuted} mt-1 leading-snug`}>
              {t('settings.report.subtitle')}
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <FieldLabel htmlFor="bug-category">{t('settings.report.categoryLabel')}</FieldLabel>
            <select
              id="bug-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={selectClass}
              required
            >
              <option value="">{t('settings.report.categoryPlaceholder')}</option>
              {BUG_REPORT_CATEGORIES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {t(`settings.report.categories.${opt.value}`)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <FieldLabel htmlFor="bug-page">{t('settings.report.pageLabel')}</FieldLabel>
            <select
              id="bug-page"
              value={pageArea}
              onChange={(e) => setPageArea(e.target.value)}
              className={selectClass}
              required
            >
              <option value="">{t('settings.report.pagePlaceholder')}</option>
              {BUG_REPORT_PAGE_AREAS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {t(`settings.report.areas.${opt.value}`)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <FieldLabel htmlFor="bug-description">{t('settings.report.descriptionLabel')}</FieldLabel>
            <textarea
              id="bug-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={textareaClass}
              placeholder={t('settings.report.descriptionPlaceholder')}
              maxLength={2000}
              required
            />
            <HelpText>{t('settings.report.charCount', { count: description.trim().length })}</HelpText>
          </div>

          <div>
            <FieldLabel>{t('settings.report.photosLabel')}</FieldLabel>
            <div className="flex flex-wrap gap-3">
              {photos.map((photo, index) => (
                <div
                  key={photo.storageKey}
                  className={`relative w-24 h-24 rounded-2xl overflow-hidden border ${shellBorder} bg-[#F7F3EE] dark:bg-muted`}
                >
                  <img
                    src={photo.previewUrl || photo.url}
                    alt={t('settings.report.screenshotAlt', { index: index + 1 })}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => void removePhoto(index)}
                    className="absolute top-1 right-1 w-7 h-7 rounded-full bg-black/60 text-white flex items-center justify-center"
                    aria-label={t('settings.report.removePhotoAria')}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}

              {photos.length < MAX_PHOTOS ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className={`w-24 h-24 rounded-2xl border border-dashed ${shellBorder} flex flex-col items-center justify-center gap-1 ${textMuted} active:opacity-70 disabled:opacity-50`}
                >
                  {uploading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      <ImagePlus className={`w-5 h-5 ${textBrand}`} />
                      <span className="text-xs font-medium">{t('settings.report.addPhoto')}</span>
                    </>
                  )}
                </button>
              ) : null}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png"
              multiple
              className="hidden"
              onChange={(e) => void handlePickPhotos(e)}
            />
            <HelpText>{t('settings.report.photosHelp', { count: MAX_PHOTOS, mb: MAX_MB })}</HelpText>
          </div>
        </div>
      </div>

      {error ? (
        <p className="text-sm text-[#EF4444] px-1" role="alert">{error}</p>
      ) : null}

      <button
        type="submit"
        disabled={submitting || uploading}
        className="w-full min-h-[52px] rounded-2xl text-base font-semibold text-white disabled:opacity-60"
        style={{ background: PRIMARY_BTN_GRADIENT }}
      >
        {submitting ? t('settings.report.sending') : t('settings.report.sendReport')}
      </button>

      <p className={`text-sm ${textMuted} text-center px-2 leading-relaxed`}>
        {t('settings.report.autoInclude')}
      </p>
    </form>
  );
}
