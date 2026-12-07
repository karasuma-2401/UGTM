import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  GraduationCap,
  Minus,
  Move,
  Pause,
  Play,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { useAuth } from '@/shared/auth';
import { ThesisSearch } from '../library/ThesisSearch';
import { campusViews } from './campusJourney';
import { CampusLoading } from './CampusLoading';
import { useCampusPresence } from './campusPresenceContext';
import type { CinemaShotInfo } from './CampusScene';

const CampusScene = lazy(() => import('./CampusScene'));

const CAMPUS_CAPTIONS: Record<string, string> = {
  'Cổng A': 'Lối vào chính khuôn viên UIT · ĐHQG-HCM',
  'Tòa nhà E': 'Trung tâm học thuật và hội đồng bảo vệ',
  'Sân trường': 'Không gian sự kiện và kết nối sinh viên',
  'Giảng đường C': 'Khu giảng đường và trao đổi đề tài',
  'Nhà phục vụ sinh viên': 'Khu tiện ích, sinh hoạt và làm việc nhóm',
  'Sân nhà B': 'Sân vòng cung gắn liền với các học kỳ',
  'Nhà D · Cổng B': 'Khu hội trường D và lối kết nối Cổng B',
  'Cụm sân thể thao': 'Khu rèn luyện thể chất phía sau trường',
  'Nhà A · Thư viện': 'Tra cứu tài liệu và lưu chiểu khóa luận',
  'Toàn cảnh từ trên cao': 'Góc nhìn bao quát toàn bộ khuôn viên UIT',
};

const FEATURED_VIEW_INDICES = [0, 8, 1, 3];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Tìm hướng nghiên cứu',
    roles: 'Sinh viên · Giảng viên',
    description: 'Khám phá đề tài, đăng ký nhóm và xác định hướng đi cùng giảng viên hướng dẫn.',
  },
  {
    step: '02',
    title: 'Phát triển ý tưởng',
    roles: 'Sinh viên · Giảng viên',
    description: 'Nộp đề cương, cập nhật các mốc tiến độ và tiếp nhận phản hồi từ giảng viên.',
  },
  {
    step: '03',
    title: 'Bảo vệ công trình',
    roles: 'Hội đồng · Khoa',
    description: 'Hoàn thiện báo cáo, tham gia phản biện, bảo vệ trước hội đồng và theo dõi kết quả.',
  },
  {
    step: '04',
    title: 'Lưu giữ tri thức',
    roles: 'Sinh viên · Khoa',
    description: 'Nộp hồ sơ lưu chiểu, hoàn tất nghiệm thu và lan tỏa tri thức đến các khóa tiếp theo.',
  },
] as const;

export function HomeEntry() {
  const { isAuthenticated, isLoading } = useAuth();
  return isAuthenticated && !isLoading ? <Navigate to="/dashboard" replace /> : <LandingPage />;
}

export function LandingPage() {
  const [view, setView] = useState(0);
  const [cameraReset, setCameraReset] = useState(0);
  const [interactive, setInteractive] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [zoomStep, setZoomStep] = useState(0);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [campusReady, setCampusReady] = useState(false);
  const [cinemaShot, setCinemaShot] = useState<CinemaShotInfo | null>(null);
  const [allViewsOpen, setAllViewsOpen] = useState(false);
  const viewMenuRef = useRef<HTMLDivElement>(null);
  const presence = useCampusPresence();
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    document.title = 'UGTM · Từ ý tưởng đến dấu ấn khóa luận';
  }, []);

  useEffect(() => {
    if (!playing) return;
    const stop = () => {
      if (document.hidden) setPlaying(false);
    };
    document.addEventListener('visibilitychange', stop);
    return () => {
      document.removeEventListener('visibilitychange', stop);
    };
  }, [playing]);

  useEffect(() => {
    if (!allViewsOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (viewMenuRef.current && !viewMenuRef.current.contains(event.target as Node)) {
        setAllViewsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAllViewsOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [allViewsOpen]);

  const selectView = useCallback((index: number) => {
    const normalized = ((index % campusViews.length) + campusViews.length) % campusViews.length;
    setView(normalized);
    setCameraReset((current) => current + 1);
    setPlaying(false);
    setInteractive(false);
    setHasInteracted(true);
    setAllViewsOpen(false);
  }, []);

  const handleInteractStart = useCallback(() => {
    setHasInteracted(true);
    setPlaying(false);
  }, []);

  const handleCampusReady = useCallback(() => {
    setCampusReady(true);
  }, []);

  const handleHeroTour = () => {
    const nextPlaying = !playing;
    setPlaying(nextPlaying);
    setInteractive(false);
    setHasInteracted(true);
    setAllViewsOpen(false);
    if (nextPlaying && window.innerWidth <= 760) {
      document.getElementById('campus')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const activeView = campusViews[view] ?? campusViews[0];
  const activeCaption = cinemaShot
    ? cinemaShot.subtitle
    : (CAMPUS_CAPTIONS[activeView.name] ?? 'Khám phá khuôn viên UIT 3D');
  const activeBadge = cinemaShot
    ? 'Flycam 3D'
    : `${String(view + 1).padStart(2, '0')}/${campusViews.length}`;
  const activeHeading = cinemaShot ? cinemaShot.title : activeView.name;
  const isFeaturedView = FEATURED_VIEW_INDICES.includes(view);
  const onlineCount = presence.snapshot?.visitors.length ?? 0;

  return (
    <>
      <section className="landing-hero" aria-labelledby="landing-title">
        <div className="public-container landing-hero-inner">
          <div className="landing-hero-copy">
            <h1 id="landing-title">
              Từ ý tưởng tại{' '}
              <span className="hero-uit">
                UIT<span className="hero-period">.</span>
              </span>{' '}
              <br />
              Đến dấu ấn{' '}
              <br />
              <span className="hero-blue">khóa luận.</span>
            </h1>
            <p>
              Khám phá những công trình đã hoàn thành.
              <br className="desktop-break" /> Viết tiếp hành trình nghiên cứu của riêng bạn.
            </p>
            <div className="landing-hero-actions">
              <a href="#library" className="public-button public-button-blue">
                Tra cứu khóa luận
                <ArrowUpRight size={18} className="btn-arrow-up" />
              </a>
              <button
                type="button"
                className={`public-button public-button-outline ${playing ? 'is-touring' : ''}`}
                aria-pressed={playing}
                onClick={handleHeroTour}
              >
                {playing ? <Pause size={16} /> : <Play size={16} />}
                {playing ? 'Dừng tham quan' : 'Tham quan khuôn viên 3D'}
              </button>
            </div>
            <div className="hero-product-note">
              <GraduationCap size={18} aria-hidden="true" />
              <span>UGTM · Đồng hành cùng khóa luận tốt nghiệp</span>
            </div>
          </div>

          <div
            id="campus"
            className="hero-campus-explorer"
            role="region"
            aria-label="Khám phá khuôn viên UIT 3D"
            tabIndex={-1}
          >
            <div className="hero-campus">
              <div className="hero-campus-glow" aria-hidden="true" />

              {presence.status === 'connected' && (
                <div className="campus-stage-meta">
                  <span className="campus-presence-pill" role="status">
                    <span className="campus-caption-dot" aria-hidden="true" />
                    <span className="tabular-nums">{onlineCount}</span> người đang trực tuyến
                  </span>
                </div>
              )}

              {campusReady && !hasInteracted && !playing && (
                <div className="campus-drag-hint" aria-hidden="true">
                  <Move size={14} />
                  <span>Kéo trực tiếp để xoay mô hình</span>
                </div>
              )}

              <Suspense fallback={<CampusLoading />}>
                <CampusScene
                  view={view}
                  resetKey={cameraReset}
                  interactive={interactive}
                  visitors={presence.snapshot?.visitors}
                  serverTime={presence.snapshot?.serverTime}
                  zoomStep={zoomStep}
                  touring={playing}
                  onViewChange={setView}
                  onShotChange={setCinemaShot}
                  onInteractStart={handleInteractStart}
                  onReady={handleCampusReady}
                />
              </Suspense>
            </div>

            <div className="hero-campus-dock">
              <div className="campus-dock-top">
                <div className="campus-dock-story" aria-live="polite">
                  <div className="campus-dock-title-row">
                    <span className="campus-dock-index">{activeBadge}</span>
                    <strong className="campus-dock-name">{activeHeading}</strong>
                  </div>
                  <p className="campus-dock-caption">{activeCaption}</p>
                </div>

                <div className="campus-dock-actions">
                  <button
                    type="button"
                    className={`campus-control campus-play ${playing ? 'active' : ''}`}
                    aria-pressed={playing}
                    title={playing ? 'Dừng tham quan tự động' : 'Tham quan khuôn viên tự động'}
                    onClick={() => {
                      setPlaying(!playing);
                      setInteractive(false);
                      setHasInteracted(true);
                    }}
                  >
                    {playing ? <Pause size={15} /> : <Play size={15} />}
                    <span className="campus-control-label">
                      {playing ? 'Dừng' : 'Tham quan'}
                    </span>
                  </button>

                  <button
                    type="button"
                    className={`campus-control campus-orbit-toggle ${interactive ? 'active' : ''}`}
                    aria-pressed={interactive}
                    title={
                      interactive
                        ? 'Đang bật xoay và thu phóng 3D — nhấn để tắt'
                        : 'Bật thu phóng bằng con lăn chuột hoặc kéo xoay trên màn hình cảm ứng'
                    }
                    onClick={() => {
                      setInteractive(!interactive);
                      setPlaying(false);
                      setHasInteracted(true);
                    }}
                  >
                    <Move size={15} />
                    <span className="campus-control-label">
                      {interactive ? 'Đang bật xoay' : 'Xoay & Phóng'}
                    </span>
                  </button>

                  <div className="campus-zoom-controls" role="group" aria-label="Thu phóng và đặt lại">
                    <button
                      type="button"
                      className="campus-control campus-icon-control"
                      aria-label="Phóng to mô hình"
                      title="Phóng to"
                      onClick={() => {
                        setPlaying(false);
                        setInteractive(true);
                        setHasInteracted(true);
                        setZoomStep((current) => current + 1);
                      }}
                    >
                      <Plus size={15} />
                    </button>
                    <button
                      type="button"
                      className="campus-control campus-icon-control"
                      aria-label="Thu nhỏ mô hình"
                      title="Thu nhỏ"
                      onClick={() => {
                        setPlaying(false);
                        setInteractive(true);
                        setHasInteracted(true);
                        setZoomStep((current) => current - 1);
                      }}
                    >
                      <Minus size={15} />
                    </button>
                    <button
                      type="button"
                      className="campus-control campus-icon-control"
                      aria-label="Đặt lại góc nhìn ban đầu"
                      title="Đặt lại góc nhìn"
                      onClick={() => {
                        setPlaying(false);
                        setInteractive(false);
                        setView(0);
                        setCameraReset((current) => current + 1);
                      }}
                    >
                      <RotateCcw size={15} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="campus-dock-views">
                <div className="campus-stepper" role="group" aria-label="Chuyển góc nhìn nhanh">
                  <button
                    type="button"
                    className="campus-step-btn"
                    aria-label="Góc nhìn trước"
                    title="Góc nhìn trước"
                    onClick={() => selectView(view - 1)}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    className="campus-step-btn"
                    aria-label="Góc nhìn tiếp theo"
                    title="Góc nhìn tiếp theo"
                    onClick={() => selectView(view + 1)}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>

                {/* Desktop: 4 điểm biểu tượng + popover đầy đủ 10 góc nhìn */}
                <div className="campus-desktop-views" ref={viewMenuRef}>
                  <div
                    className="campus-view-buttons"
                    role="group"
                    aria-label="Góc nhìn khuôn viên nổi bật"
                  >
                    {FEATURED_VIEW_INDICES.map((index) => {
                      const item = campusViews[index];
                      return (
                        <button
                          type="button"
                          key={item.name}
                          aria-pressed={view === index}
                          onClick={() => selectView(index)}
                        >
                          {item.name}
                        </button>
                      );
                    })}
                  </div>

                  <div className="campus-all-views-anchor">
                    <button
                      type="button"
                      className={`campus-all-views-trigger ${!isFeaturedView ? 'has-active-hidden' : ''}`}
                      aria-expanded={allViewsOpen}
                      aria-controls="campus-all-views-popover"
                      onClick={() => setAllViewsOpen((open) => !open)}
                    >
                      <Compass size={14} aria-hidden="true" />
                      <span>{!isFeaturedView ? activeView.name : 'Tất cả (10)'}</span>
                      <ChevronDown
                        size={14}
                        className={allViewsOpen ? 'is-rotated' : ''}
                        aria-hidden="true"
                      />
                    </button>

                    {allViewsOpen && (
                      <div
                        id="campus-all-views-popover"
                        className="campus-views-popover"
                        role="group"
                        aria-label="Tất cả 10 góc nhìn khuôn viên"
                      >
                        {campusViews.map((item, index) => (
                          <button
                            type="button"
                            key={item.name}
                            className="campus-popover-item"
                            aria-pressed={view === index}
                            onClick={() => selectView(index)}
                          >
                            <span className="campus-popover-num">
                              {String(index + 1).padStart(2, '0')}
                            </span>
                            <span>{item.name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Mobile: dải cuộn ngang 1 dòng duy nhất cho cả 10 điểm */}
                <div
                  className="campus-mobile-views"
                  role="group"
                  aria-label="Chọn góc nhìn khuôn viên"
                >
                  {campusViews.map((item, index) => (
                    <button
                      type="button"
                      key={item.name}
                      aria-pressed={view === index}
                      onClick={() => selectView(index)}
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="public-container hero-bottom-line">
          <span>Trường Đại học Công nghệ Thông tin · ĐHQG-HCM</span>
          <a href="#library">
            Khám phá kho khóa luận
            <ArrowDown size={15} />
          </a>
        </div>
      </section>

      <section id="library" className="landing-library-section" aria-labelledby="library-title">
        <div className="public-container">
          <div className="public-section-heading">
            <h2 id="library-title">
              Những ý tưởng đã
              <br />
              <span>đi xa hơn giảng đường.</span>
            </h2>
            <p>
              Tra cứu khóa luận qua các năm học.
              <br />
              Tìm cảm hứng cho bước tiếp theo của bạn.
            </p>
          </div>
          <ThesisSearch preview />
        </div>
      </section>

      <section id="about" className="landing-about-section" aria-labelledby="about-title">
        <div className="public-container landing-about-grid">
          <div className="landing-about-intro">
            <h2 id="about-title">
              Một hành trình.
              <br />
              <span>Mọi cột mốc.</span>
            </h2>
            <p>
              UGTM kết nối các bước thực hiện khóa luận, giúp sinh viên, giảng viên và Khoa theo dõi
              công việc thống nhất trong cùng một hệ thống.
            </p>
            <Link to={isAuthenticated ? '/dashboard' : '/login'} className="public-text-link">
              {isAuthenticated ? 'Vào hệ thống UGTM' : 'Đăng nhập để bắt đầu'}
              <ArrowUpRight size={18} />
            </Link>
          </div>
          <ol className="landing-workflow">
            {WORKFLOW_STEPS.map((item) => (
              <li key={item.step}>
                <span className="workflow-step" aria-hidden="true">
                  {item.step}
                </span>
                <div className="workflow-content">
                  <div className="workflow-header">
                    <h3>{item.title}</h3>
                    <span className="workflow-roles">{item.roles}</span>
                  </div>
                  <p>{item.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="landing-entry-section">
        <div className="public-container landing-entry-inner">
          <div>
            <h2>
              Ý tưởng tiếp theo,
              <br />
              <span>bắt đầu từ bạn.</span>
            </h2>
            <p>
              Từ một câu hỏi nhỏ đến một công trình của riêng mình.
              <br />
              UGTM đồng hành cùng bạn qua từng cột mốc.
            </p>
          </div>
          <Link
            to={isAuthenticated ? '/dashboard' : '/login'}
            className="public-button public-button-orange"
          >
            {isAuthenticated ? 'Vào hệ thống UGTM' : 'Đăng nhập UGTM'}
            <ChevronRight size={19} className="btn-arrow-right" />
          </Link>
        </div>
      </section>
    </>
  );
}
