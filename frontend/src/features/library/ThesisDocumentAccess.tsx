import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, BookOpen, Download, FileText, LockKeyhole } from 'lucide-react';
import axios from 'axios';
import { useAuth } from '@/shared/auth';
import { getThesisDocument } from './libraryApi';

function formatDocumentSize(bytes?: number | null) {
  if (!bytes || bytes <= 0) return null;
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toLocaleString('vi-VN', { maximumFractionDigits: 2 })} MB`;
}

function getFileFormat(fileName?: string | null): 'PDF' | 'DOCX' {
  return fileName?.toLowerCase().endsWith('.docx') ? 'DOCX' : 'PDF';
}

// Keyed by publication/account in the detail page: a private URL cannot survive an account change.
export function ThesisDocumentAccess({
  slug,
  hasDocument,
  documentFileName,
  documentFileSize,
  documentPageCount,
}: {
  slug: string;
  hasDocument: boolean;
  documentFileName?: string | null;
  documentFileSize?: number | null;
  documentPageCount?: number | null;
}) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const mounted = useRef(false);
  const [state, setState] = useState<{
    url?: string;
    expiresAt?: string;
    error?: string;
    loading?: boolean;
  }>({});

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!state.expiresAt) return;
    const timer = setTimeout(
      () => setState({}),
      Math.max(0, new Date(state.expiresAt).getTime() - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [state.expiresAt]);

  async function requestDocument() {
    setState({ loading: true });
    try {
      const result = await getThesisDocument(slug);
      if (mounted.current) setState({ url: result.downloadUrl, expiresAt: result.expiresAt });
    } catch (error) {
      if (mounted.current)
        setState({
          error:
            axios.isAxiosError(error) && error.response?.status === 403
              ? 'Tài khoản của bạn chưa được cấp quyền đọc tài liệu này.'
              : 'Chưa mở được tài liệu. Bạn hãy thử lại.',
        });
    }
  }

  const format = getFileFormat(documentFileName);
  const sizeLabel = formatDocumentSize(documentFileSize);
  const metaParts = [
    format,
    sizeLabel,
    documentPageCount && documentPageCount > 0 ? `${documentPageCount} trang` : null,
  ].filter(Boolean);

  return (
    <div className="thesis-document-action">
      <div className="thesis-document-action-head">
        <BookOpen size={20} aria-hidden="true" />
        <h3>Tài liệu khóa luận</h3>
      </div>

      {hasDocument && documentFileName && (
        <div className="thesis-file-card">
          <div className="thesis-file-card-icon" aria-hidden="true">
            <FileText size={18} />
          </div>
          <div className="thesis-file-card-body">
            <p className="thesis-file-name" title={documentFileName}>
              {documentFileName}
            </p>
            {metaParts.length > 0 && (
              <p className="thesis-file-meta">{metaParts.join(' · ')}</p>
            )}
          </div>
        </div>
      )}

      {!hasDocument ? (
        <p className="thesis-document-unavailable">
          Tài liệu hiện chưa được mở để đọc trực tuyến.
        </p>
      ) : !isAuthenticated ? (
        <>
          <p>Đăng nhập tài khoản UGTM để đọc hoặc tải tài liệu được cấp quyền.</p>
          <Link to="/login" state={{ from: location }} className="public-button public-button-blue">
            <LockKeyhole size={16} />
            Đăng nhập để đọc
          </Link>
        </>
      ) : state.url ? (
        <>
          <p>Tài liệu đã sẵn sàng. Liên kết có thời hạn ngắn để bảo vệ hồ sơ.</p>
          <a
            href={state.url}
            target="_blank"
            rel="noreferrer"
            className="public-button public-button-blue"
          >
            {format === 'DOCX' ? 'Tải xuống tệp (.docx)' : 'Mở / tải PDF'}
            <ArrowUpRight size={17} />
          </a>
        </>
      ) : (
        <>
          <p>
            {format === 'DOCX'
              ? 'Tài liệu Word (.docx) dành cho tài khoản UGTM được cấp quyền.'
              : 'Tài liệu PDF dành cho tài khoản UGTM được cấp quyền.'}
          </p>
          <button
            disabled={state.loading}
            type="button"
            onClick={() => void requestDocument()}
            className="public-button public-button-blue"
          >
            <Download size={16} />
            {state.loading
              ? 'Đang mở tài liệu…'
              : format === 'DOCX'
                ? 'Tải tài liệu (.docx)'
                : 'Đọc / tải PDF'}
          </button>
        </>
      )}
      {state.error && (
        <p role="alert" className="library-error-text">
          {state.error}
        </p>
      )}
    </div>
  );
}
