import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { InlineAlert } from '@/components/ui/inline-alert';
import { PageHeader } from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { httpClient } from '../../shared/api/httpClient';
import { modules } from '../../shared/config/modules';

interface PingResponse {
  module: string;
  status: string;
}

export function ModulePingPage() {
  const { modulePath } = useParams<{ modulePath: string }>();
  const module = modules.find((m) => m.path === modulePath);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['module-ping', module?.key],
    queryFn: async () => {
      const response = await httpClient.get<PingResponse>(
        `/api/modules/${module!.key}/ping`,
      );
      return response.data;
    },
    enabled: Boolean(module),
  });

  if (!module) {
    return (
      <InlineAlert tone="error" title="Không tìm thấy phân hệ">
        Đường dẫn phân hệ không tồn tại trong cấu hình hệ thống.
      </InlineAlert>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        compact
        accent
        title={module.label}
        description="Trang kiểm tra kết nối dịch vụ (chỉ bật trong môi trường phát triển)."
      />
      <Card className="p-5">
        {isLoading && <Skeleton className="h-6 w-72 rounded-lg" />}
        {isError && (
          <InlineAlert tone="error" title="Không gọi được backend">
            {error instanceof Error ? error.message : String(error)}
          </InlineAlert>
        )}
        {data && (
          <p className="text-sm text-ink-body">
            Backend module <strong className="font-semibold text-ink-primary">{data.module}</strong>{' '}
            đang phản hồi:{' '}
            <code className="rounded-md bg-surface-muted px-2 py-0.5 font-mono text-xs text-ink-heading">
              {data.status}
            </code>
          </p>
        )}
      </Card>
    </div>
  );
}
