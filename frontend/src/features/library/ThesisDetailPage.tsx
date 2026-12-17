import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, FileText } from 'lucide-react';
import { useAuth } from '@/shared/auth';
import { getThesis, LibraryError } from './libraryApi';
import { ThesisDocumentAccess } from './ThesisDocumentAccess';

export function ThesisDetailPage() {
  const { slug = '' } = useParams();
  const { user, isAuthenticated } = useAuth();
  const query = useQuery({
    queryKey: ['public-thesis', slug],
    queryFn: ({ signal }) => getThesis(slug, signal),
    networkMode: 'always',
    retry: false,
  });
  const thesis = query.data;
  useEffect(() => {
    document.title = thesis ? `${thesis.title} · UGTM` : 'Chi tiết khóa luận · UGTM';
  }, [thesis]);

  const termLabel = thesis
    ? [thesis.academicYear, thesis.semester].filter(Boolean).join(' · ')
    : '';
  const headingMeta = thesis
    ? [thesis.department, thesis.academicYear, thesis.semester].filter(Boolean)
    : [];
  const docFormat = thesis?.documentFileName?.toLowerCase().endsWith('.docx') ? 'DOCX' : 'PDF';

  return (
    <div className="public-container thesis-detail-page">
      <Link to="/library" className="public-back">
        <ArrowLeft size={16} />
        Kho khóa luận
      </Link>
      {query.isPending ? (
        <div className="library-state" role="status">
          Đang tải thông tin khóa luận…
        </div>
      ) : query.isError ? (
        <div className="library-state" role="alert">
          <BookOpen size={30} />
          <h1>
            {query.error instanceof LibraryError && query.error.status === 404
              ? 'Không tìm thấy khóa luận'
              : 'Chưa tải được khóa luận'}
          </h1>
          <p>{query.error.message}</p>
          <button
            type="button"
            className="public-button public-button-outline"
            onClick={() => void query.refetch()}
          >
            Thử lại
          </button>
        </div>
      ) : (
        thesis && (
          <>
            <div className="thesis-detail-heading">
              <h1>{thesis.title}</h1>
              {(headingMeta.length > 0 || thesis.hasDocument) && (
                <div className="thesis-detail-meta-strip">
                  {headingMeta.map((item) => (
                    <span key={item} className="thesis-detail-pill">
                      {item}
                    </span>
                  ))}
                  {thesis.hasDocument && (
                    <span className="thesis-detail-pill thesis-detail-pill-doc">
                      <FileText size={13} aria-hidden="true" />
                      Có tài liệu {docFormat}
                      {thesis.documentPageCount ? ` · ${thesis.documentPageCount} trang` : ''}
                    </span>
                  )}
                </div>
              )}
            </div>
            <div className="thesis-detail-grid">
              <article>
                <h2>Tóm tắt nghiên cứu</h2>
                {thesis.abstract ? (
                  <p className="thesis-full-abstract">{thesis.abstract}</p>
                ) : (
                  <p className="thesis-empty-abstract">
                    Chưa có thông tin tóm tắt cho khóa luận lưu trữ này.
                  </p>
                )}
                {thesis.keywords.length > 0 && (
                  <>
                    <h2>Từ khóa</h2>
                    <div className="thesis-keywords">
                      {thesis.keywords.map((keyword) => (
                        <span key={keyword}>{keyword}</span>
                      ))}
                    </div>
                  </>
                )}
              </article>
              <aside className="thesis-document-panel">
                <h2>Thông tin khóa luận</h2>
                <dl>
                  <dt>Sinh viên thực hiện</dt>
                  <dd className={thesis.authors.length ? undefined : 'is-missing'}>
                    {thesis.authors.join(', ') || 'Chưa cập nhật'}
                  </dd>
                  <dt>Giảng viên hướng dẫn</dt>
                  <dd className={thesis.advisor ? undefined : 'is-missing'}>
                    {thesis.advisor || 'Chưa cập nhật'}
                  </dd>
                  {thesis.department && (
                    <>
                      <dt>Khoa / Ngành</dt>
                      <dd>{thesis.department}</dd>
                    </>
                  )}
                  <dt>Năm học · Học kỳ / Đợt</dt>
                  <dd className={termLabel ? undefined : 'is-missing'}>
                    {termLabel || 'Chưa cập nhật'}
                  </dd>
                </dl>
                <ThesisDocumentAccess
                  key={`${slug}:${isAuthenticated}:${user?.id ?? ''}`}
                  slug={slug}
                  hasDocument={thesis.hasDocument}
                  documentFileName={thesis.documentFileName}
                  documentFileSize={thesis.documentFileSize}
                  documentPageCount={thesis.documentPageCount}
                />
              </aside>
            </div>
          </>
        )
      )}
    </div>
  );
}
