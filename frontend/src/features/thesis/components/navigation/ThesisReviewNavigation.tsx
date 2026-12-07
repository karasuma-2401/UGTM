import { useLocation } from 'react-router-dom';
import { ClipboardCheck, FileText } from 'lucide-react';
import { NavigationTabs, type TabItem } from '@/components/ui/navigation-tabs';

const REVIEW_TABS: TabItem[] = [
  {
    id: 'syllabus',
    href: '/thesis/review/syllabus',
    label: 'Cổng 1 - Thẩm định đề cương',
    icon: FileText,
  },
  {
    id: 'midterm',
    href: '/thesis/review/midterm',
    label: 'Cổng 2 - Thẩm định báo cáo giữa kỳ',
    icon: ClipboardCheck,
  },
];

export function ThesisReviewNavigation() {
  const { pathname } = useLocation();
  const activeId = pathname.startsWith('/thesis/review/midterm') ? 'midterm' : 'syllabus';

  return (
    <NavigationTabs
      tabs={REVIEW_TABS}
      activeId={activeId}
      continuityKey="thesis-review-tabs"
      ariaLabel="Thẩm định các cổng khóa luận"
      variant="underline"
    />
  );
}
