import { useEffect, useState } from 'react';
import { ArrowLeft, Download, ExternalLink, FileText } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { WorkspaceLayout } from '../components/layout/WorkspaceLayout';
import { EmptyState } from '../components/ui/EmptyState';
import { Badge } from '../components/ui/Badge';
import { api } from '../services/api';

export function ResourceDetailPage() {
  const { id } = useParams();
  const [resource, setResource] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .resource(id)
      .then((data) => setResource(data.resource))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <WorkspaceLayout>
      <div className="space-y-5">
        <Link
          to="/resources"
          className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#0066CC] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          Library
        </Link>

        {loading ? (
          <div className="py-16 text-center text-[14px] text-[#6E6E73]">Loading...</div>
        ) : error || !resource ? (
          <EmptyState icon={FileText} title={error || 'File not found'} />
        ) : (
          <div className="overflow-hidden rounded-[16px] border border-[#E5E5EA] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="flex flex-col gap-4 border-b border-[#E5E5EA] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="info">{resource.categoryName}</Badge>
                  <span className="text-[12px] tracking-[-0.005em] text-[#6E6E73]">
                    {resource.programmeName} · {resource.semesterName} · {resource.subjectCode}
                  </span>
                </div>
                <h1 className="mt-2 truncate text-[20px] font-semibold leading-[1.2] tracking-[-0.022em] text-[#1D1D1F] sm:text-[22px]">
                  {resource.title}
                </h1>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={api.previewUrl(resource.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#D2D2D7] bg-white px-4 text-[14px] font-medium text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7] sm:h-9 sm:flex-none"
                >
                  <ExternalLink className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  Open PDF
                </a>
                <a
                  href={api.downloadUrl(resource.id)}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0071E3] px-5 text-[14px] font-medium text-white transition-colors hover:bg-[#0066CC] sm:h-9 sm:flex-none"
                >
                  <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  Download
                </a>
              </div>
            </div>

            <div className="bg-[#F5F5F7]">
              <iframe
                title={resource.title}
                src={api.previewUrl(resource.id)}
                className="h-[66dvh] w-full border-0 sm:h-[75vh]"
              />
            </div>
          </div>
        )}
      </div>
    </WorkspaceLayout>
  );
}
