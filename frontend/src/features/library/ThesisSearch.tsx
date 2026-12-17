import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { findTheses, readSearch, searchParams } from './libraryApi';

interface FilterOption {
  value: string;
  label: string;
}

function PublicFilterSelect({
  id,
  label,
  value,
  options,
  open,
  onOpenChange,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: FilterOption[];
  open: boolean;
  onOpenChange: (next: boolean) => void;
  onChange: (value: string) => void;
}) {
  const selected = options.find((option) => option.value === value) ?? options[0];
  const labelId = `${id}-label`;
  const listboxId = `${id}-listbox`;

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      onOpenChange(false);
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        onOpenChange(true);
        return;
      }
      const currentIndex = options.findIndex((option) => option.value === value);
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const nextIndex = (currentIndex + step + options.length) % options.length;
      const nextOption = options[nextIndex];
      if (nextOption) onChange(nextOption.value);
    }
  }

  return (
    <div
      className={`public-select-field ${open ? 'is-open' : ''}`}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault();
          onOpenChange(false);
        }
      }}
    >
      <span id={labelId} className="public-select-label">
        {label}
      </span>
      <button
        id={id}
        type="button"
        role="combobox"
        aria-labelledby={labelId}
        aria-controls={listboxId}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`public-select-trigger ${value ? 'has-value' : ''}`}
        onClick={() => onOpenChange(!open)}
        onKeyDown={handleKeyDown}
      >
        <span className="public-select-value">{selected?.label ?? ''}</span>
        <ChevronDown
          size={16}
          className={`public-select-chevron ${open ? 'is-rotated' : ''}`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <>
          <div
            className="public-select-backdrop"
            aria-hidden="true"
            onClick={() => onOpenChange(false)}
          />
          <ul id={listboxId} role="listbox" aria-labelledby={labelId} className="public-select-menu">
            {options.map((option) => {
              const isSelected = option.value === value;
              return (
                <li key={option.value || '__all__'} role="presentation">
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`public-select-option ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => {
                      onChange(option.value);
                      onOpenChange(false);
                    }}
                  >
                    <span>{option.label}</span>
                    {isSelected && <Check size={15} aria-hidden="true" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

function SearchForm({
  initialValue,
  onSearch,
}: {
  initialValue: string;
  onSearch: (value: string) => void;
}) {
  const [draft, setDraft] = useState(initialValue);
  function submit(event: FormEvent) {
    event.preventDefault();
    onSearch(draft.trim());
  }
  return (
    <form onSubmit={submit} role="search" className="thesis-search-form">
      <label className="public-sr-only" htmlFor="thesis-search-input">
        Tìm khóa luận theo tên, từ khóa, tác giả hoặc giảng viên
      </label>
      <Search size={22} aria-hidden="true" />
      <input
        id="thesis-search-input"
        name="q"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        maxLength={200}
        placeholder="Tên khóa luận, từ khóa, tác giả, giảng viên…"
      />
      <button type="submit" className="public-button public-button-blue">
        Tìm kiếm
        <ArrowRight size={18} />
      </button>
    </form>
  );
}

export function ThesisSearch({ preview = false }: { preview?: boolean }) {
  const [params, setParams] = useSearchParams();
  const search = readSearch(params);
  const [filterOpen, setFilterOpen] = useState(!preview);
  const [openFilter, setOpenFilter] = useState<string | null>(null);
  const pageSize = preview ? 4 : 12;
  const query = useQuery({
    queryKey: ['public-theses', search, pageSize],
    queryFn: ({ signal }) => findTheses(search, pageSize, signal),
    networkMode: 'always',
    retry: false,
    staleTime: 60_000,
  });
  function apply(values: Partial<typeof search>) {
    setParams(searchParams({ ...search, ...values, page: values.page ?? 1 }, pageSize), {
      preventScrollReset: true,
    });
  }
  const activeFilters = Boolean(search.q || search.year || search.semester || search.department);
  const data = query.data;
  const pageOutOfRange = Boolean(
    data && data.totalCount > 0 && search.page > Math.ceil(data.totalCount / pageSize),
  );
  const quickYears = (data?.years ?? []).slice(0, 3);
  const quickDepartments = (data?.departments ?? []).slice(0, 4);
  const hasQuickFacets = quickYears.length > 0 || quickDepartments.length > 0;
  return (
    <div className="thesis-search">
      <SearchForm key={search.q} initialValue={search.q} onSearch={(q) => apply({ q })} />
      <div className="thesis-toolbar">
        <span>Khám phá theo năm học, học kỳ và lĩnh vực nghiên cứu.</span>
        <button
          type="button"
          className="public-text-button"
          aria-expanded={filterOpen}
          aria-controls="thesis-filters"
          onClick={() => setFilterOpen(!filterOpen)}
        >
          <SlidersHorizontal size={16} />
          Bộ lọc
          {activeFilters && (
            <span className="filter-active-dot" aria-label="Có bộ lọc đang áp dụng" />
          )}
        </button>
      </div>
      {hasQuickFacets && (
        <div className="thesis-quick-facets" role="group" aria-label="Lọc nhanh theo năm học và khoa">
          {quickYears.map((year) => {
            const selected = search.year === year;
            return (
              <button
                key={`year-${year}`}
                type="button"
                className={`thesis-facet-chip ${selected ? 'is-active' : ''}`}
                aria-pressed={selected}
                onClick={() => apply({ year: selected ? '' : year })}
              >
                {year}
              </button>
            );
          })}
          {quickYears.length > 0 && quickDepartments.length > 0 && (
            <span className="thesis-facet-divider" aria-hidden="true" />
          )}
          {quickDepartments.map((department) => {
            const selected = search.department === department;
            return (
              <button
                key={`dept-${department}`}
                type="button"
                className={`thesis-facet-chip ${selected ? 'is-active' : ''}`}
                aria-pressed={selected}
                onClick={() => apply({ department: selected ? '' : department })}
              >
                {department}
              </button>
            );
          })}
        </div>
      )}
      {filterOpen && (
        <div id="thesis-filters" className="thesis-filters">
          <PublicFilterSelect
            id="thesis-filter-year"
            label="Năm học"
            value={search.year}
            open={openFilter === 'year'}
            onOpenChange={(next) => setOpenFilter(next ? 'year' : null)}
            onChange={(year) => apply({ year })}
            options={[
              { value: '', label: 'Tất cả năm học' },
              ...(data?.years ?? []).map((year) => ({ value: year, label: year })),
            ]}
          />
          <PublicFilterSelect
            id="thesis-filter-semester"
            label="Học kỳ / Đợt"
            value={search.semester}
            open={openFilter === 'semester'}
            onOpenChange={(next) => setOpenFilter(next ? 'semester' : null)}
            onChange={(semester) => apply({ semester })}
            options={[
              { value: '', label: 'Tất cả học kỳ / đợt' },
              ...(data?.semesters ?? []).map((semester) => ({ value: semester, label: semester })),
            ]}
          />
          <PublicFilterSelect
            id="thesis-filter-department"
            label="Khoa / Ngành"
            value={search.department}
            open={openFilter === 'department'}
            onOpenChange={(next) => setOpenFilter(next ? 'department' : null)}
            onChange={(department) => apply({ department })}
            options={[
              { value: '', label: 'Tất cả khoa / ngành' },
              ...(data?.departments ?? []).map((department) => ({
                value: department,
                label: department,
              })),
            ]}
          />
          <PublicFilterSelect
            id="thesis-filter-sort"
            label="Sắp xếp"
            value={search.sort}
            open={openFilter === 'sort'}
            onOpenChange={(next) => setOpenFilter(next ? 'sort' : null)}
            onChange={(sort) => apply({ sort })}
            options={[
              { value: 'newest', label: 'Mới công bố' },
              { value: 'title', label: 'Tên A–Z' },
            ]}
          />
        </div>
      )}
      <div className="thesis-result-status" role="status" aria-live="polite">
        {data && (
          <span>
            {data.totalCount.toLocaleString('vi-VN')} khóa luận
            {activeFilters ? ' phù hợp' : ' đã công bố'}
          </span>
        )}
        {activeFilters && (
          <button
            type="button"
            className="public-text-button"
            onClick={() => {
              setParams({}, { preventScrollReset: true });
            }}
          >
            <RotateCcw size={14} />
            Xóa bộ lọc
          </button>
        )}
      </div>
      {query.isPending ? (
        <div className="thesis-skeletons" role="status" aria-label="Đang tải khóa luận">
          {[0, 1].map((i) => (
            <div className="thesis-skeleton" key={i}>
              <i />
              <i />
              <i />
            </div>
          ))}
        </div>
      ) : query.isError ? (
        <div className="library-state" role="alert">
          <BookOpen size={28} />
          <h3>Chưa kết nối được kho khóa luận</h3>
          <p>Dữ liệu hiện chưa tải được. Vui lòng thử lại sau ít phút nữa.</p>
          <button
            className="public-button public-button-outline"
            type="button"
            onClick={() => void query.refetch()}
          >
            Thử lại
            <RotateCcw size={16} />
          </button>
        </div>
      ) : pageOutOfRange ? (
        <div className="library-state">
          <BookOpen size={28} />
          <h3>Trang kết quả không còn tồn tại</h3>
          <p>Danh sách khóa luận đã thay đổi. Quay về trang đầu để xem các kết quả hiện có.</p>
          <button
            type="button"
            className="public-button public-button-outline"
            onClick={() => apply({ page: 1 })}
          >
            Về trang đầu
            <ArrowRight size={16} />
          </button>
        </div>
      ) : data?.items.length === 0 ? (
        <div className="library-state">
          <BookOpen size={28} />
          <h3>
            {activeFilters ? 'Chưa tìm thấy khóa luận phù hợp' : 'Kho tri thức đang được cập nhật'}
          </h3>
          <p>
            {activeFilters
              ? 'Thử từ khóa ngắn hơn hoặc bỏ bớt bộ lọc để mở rộng kết quả.'
              : 'Các khóa luận được phép công bố sẽ xuất hiện tại đây, theo từng năm học và học kỳ.'}
          </p>
          {activeFilters && (
            <button
              type="button"
              className="public-button public-button-outline"
              onClick={() => {
                setParams({});
              }}
            >
              Xem tất cả khóa luận
              <ArrowRight size={16} />
            </button>
          )}
        </div>
      ) : (
        <div className="thesis-list">
          {data?.items.map((thesis) => (
            <article className="thesis-result" key={thesis.slug}>
              <div className="thesis-result-year">
                <span>{thesis.academicYear || 'Chưa rõ năm học'}</span>
                {thesis.semester && <small>{thesis.semester}</small>}
                {thesis.hasDocument && (
                  <small className="thesis-result-doc-tag">
                    {thesis.documentFileName?.toLowerCase().endsWith('.docx') ? 'DOCX' : 'PDF'}
                    {thesis.documentPageCount ? ` · ${thesis.documentPageCount} tr.` : ''}
                  </small>
                )}
              </div>
              <div className="thesis-result-body">
                {thesis.department && (
                  <span className="thesis-department">{thesis.department}</span>
                )}
                <h3>
                  <Link to={`/library/${thesis.slug}`}>{thesis.title}</Link>
                </h3>
                {thesis.abstract && <p className="thesis-result-abstract">{thesis.abstract}</p>}
                <p className="thesis-result-people">
                  {thesis.authors.join(', ')}
                  {thesis.advisor && <span>GVHD: {thesis.advisor}</span>}
                </p>
                <div className="thesis-keywords">
                  {thesis.keywords.slice(0, 4).map((keyword) => (
                    <span key={keyword}>{keyword}</span>
                  ))}
                </div>
              </div>
              <Link
                to={`/library/${thesis.slug}`}
                className="thesis-result-link"
                aria-label={`Xem khóa luận: ${thesis.title}`}
              >
                <ArrowUpRight size={23} />
              </Link>
            </article>
          ))}
        </div>
      )}
      {!preview && data && data.totalCount > pageSize && (
        <nav className="library-pagination" aria-label="Phân trang khóa luận">
          <button
            type="button"
            className="public-button public-button-outline"
            disabled={search.page === 1 || query.isFetching}
            onClick={() => apply({ page: search.page - 1 })}
          >
            Trang trước
          </button>
          <span>
            Trang {search.page} / {Math.ceil(data.totalCount / pageSize)}
          </span>
          <button
            type="button"
            className="public-button public-button-outline"
            disabled={search.page * pageSize >= data.totalCount || query.isFetching}
            onClick={() => apply({ page: search.page + 1 })}
          >
            Trang sau
          </button>
        </nav>
      )}
      {preview && (
        <div className="library-preview-footer">
          <p>
            <BookOpen size={16} />
            Thông tin công khai. Đăng nhập để đọc tài liệu được cấp quyền.
          </p>
          <Link
            to={`/library?${searchParams({ ...search, page: 1 })}`}
            className="public-text-link"
          >
            Xem toàn bộ kho khóa luận
            <ArrowRight size={18} />
          </Link>
        </div>
      )}
    </div>
  );
}
